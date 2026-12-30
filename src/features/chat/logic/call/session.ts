// 一通電話從頭到尾：撥號、來電、接聽、說話、掛斷。畫面只看 state.ts 的 now，要做什麼就呼叫這裡。
import { AiError } from '@/core/ai'
import { loadRepo, type TalkCall } from '@/core/feature'
import { callMe, meFor } from '@/core/identity'
import { playTone, voiceReady } from '@/core/voice'
import { wording } from '@/core/wording'
import type { ChatRepo } from '../../data/repo'
import { isBlocked } from '../block'
import { cancel } from '../engine'
import { openEar, type HearFail } from './hear'
import { forget, keep, save } from './record'
import { seatsOf } from './seats'
import { now, patch, seat, type CallNow } from './state'
import { respond, shush } from './talk'

const RING = 30_000
/** 至少響這麼久才接起來。 */
const LEAST = 1800
const LINGER = 1700
/** 你安靜這麼久，他會先開口；最多兩次，免得一直用 API。 */
const QUIET = [30_000, 70_000]

let hush: (() => void) | undefined
let ringing: ReturnType<typeof setTimeout> | undefined
let quiet: ReturnType<typeof setTimeout> | undefined
let calm = 0
let lamp: { release: () => Promise<void> } | undefined
/** 聽不到你說話的原因，畫面上會請你改用打字。 */
export type Deaf = HearFail | ''

const ear = openEar({
  onHalf: (text) => { stay(); patch({ hearing: text }) },
  onSaid: (text) => tell(text),
  onFail: (why) => patch({ mute: true, failure: `ear.${why}` }),
})
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, Math.max(0, ms)) })
const listenNow = (): void => { const c = now.value; if (c?.phase === 'talking' && !c.mute) ear.start() }

async function begin(chatId: string, by: CallNow['by'], more: Partial<CallNow>): Promise<CallNow | undefined> {
  const contact = await (await loadRepo<ChatRepo>('chat')).getContact(chatId)
  const seats = contact && seatsOf(contact, more.caller)
  // 拉黑的、群裡沒有人能說話的打不通。
  if (!contact || seats?.length === 0 || isBlocked(contact) || now.value) return
  const user = callMe(await meFor(contact))
  if (now.value) return
  now.value = { chatId, contact, user, by, phase: by === 'me' ? 'dialing' : 'ringing', lines: [], mood: 'listening', hearing: '', mute: false, silent: !voiceReady(), did: [], extras: [], ...(seats ? { seats } : {}), ...more }
  return now.value
}
function silence(): void {
  hush?.()
  hush = undefined
  clearTimeout(ringing)
}

/** 打給他。他可能不方便接。 */
export async function dial(chatId: string): Promise<boolean> {
  const call = await begin(chatId, 'me', {})
  if (!call) return false
  cancel(chatId)
  hush = playTone('dial')
  const since = Date.now()
  void turn(call, { onFirst: async () => {
    await wait(LEAST - (Date.now() - since))
    connect(call)
    await wait(350)
  } })
  return true
}
/** 他打來了。opening 是他想好的第一句話；why 是約好的時候說的原因；caller 是群裡打來的那位。 */
export async function ring(chatId: string, more: Pick<CallNow, 'opening' | 'why' | 'caller'> = {}): Promise<boolean> {
  const call = await begin(chatId, 'him', more)
  if (!call) return false
  hush = playTone('ring')
  navigator.vibrate?.([400, 250, 400, 1400, 400, 250, 400, 1400])
  ringing = setTimeout(() => { if (now.value === call) void close('missed') }, RING)
  return true
}

function connect(call: CallNow): void {
  if (now.value !== call || call.phase === 'over') return
  silence()
  navigator.vibrate?.(0)
  patch({ phase: 'talking', since: Date.now() })
  void navigator.wakeLock?.request('screen').then((x) => { if (now.value === call) lamp = x; else void x.release() }).catch(() => {})
  listenNow()
}
export async function accept(): Promise<void> {
  const call = now.value
  if (call?.phase !== 'ringing') return
  connect(call)
  // 群裡打來的那位先開口。
  const by = call.seats?.find((s) => s.id === call.caller)?.name
  await turn(call, { ready: call.opening && by ? `${by}：${call.opening}` : call.opening })
}

/** 他說一段；說完輪到你。 */
async function turn(call: CallNow, { note, ready, onFirst }: { note?: string; ready?: string; onFirst?: () => Promise<void> } = {}): Promise<void> {
  clearTimeout(quiet)
  ear.pause(true)
  try {
    const said = await respond(call, { note, ready, onFirst, onFail: () => patch({ silent: true, failure: 'voice' }) })
    if (!said || now.value !== call) return
    if (said.declined) { call.excuse = said.decline; return await close('declined') }
    keep(call)
    if (said.hang) return await close('done')
    patch({ mood: 'listening', speaker: undefined })
    void gather(call)
    ear.pause(false)
    listenNow()
    stay()
  } catch (err) {
    if (now.value !== call || (err as Error)?.name === 'AbortError') return
    console.warn('[call] failed', err)
    // 還沒接通就出錯：當成沒打通。
    if (call.phase === 'dialing') { patch({ failure: `api.${err instanceof AiError ? err.kind : 'http'}` }); return await close('cancelled') }
    patch({ mood: 'listening', failure: `api.${err instanceof AiError ? err.kind : 'http'}` })
    ear.pause(false)
  }
}

/** 群通話：其他人一個一個接起來。 */
async function gather(call: CallNow): Promise<void> {
  for (const { id } of call.seats?.filter((s) => s.state === 'waiting') ?? []) {
    await wait(500 + Math.random() * 900)
    if (now.value !== call || call.phase !== 'talking') return
    if (call.seats?.some((s) => s.id === id && s.state === 'waiting')) seat(id, 'here')
  }
}

/** 重新計算你安靜了多久。 */
function stay(): void {
  clearTimeout(quiet)
  const call = now.value
  if (call?.phase !== 'talking' || calm >= QUIET.length) return
  quiet = setTimeout(() => {
    if (now.value !== call || call.mood !== 'listening' || call.hearing) return
    calm += 1
    void turn(call, { note: wording('chat.call.quiet', { user: call.user }) })
  }, QUIET[calm])
}
/** 你說了一句（說的或打的）。他正在說時就停下來聽。 */
export function tell(text: string): void {
  const call = now.value
  if (call?.phase !== 'talking' || !text.trim()) return
  calm = 0
  shush()
  call.lines.push({ me: true, text: text.trim() })
  patch({ hearing: '' })
  keep(call)
  void turn(call)
}
/** 點一下：不等他說完，換你說。 */
export function interrupt(): void {
  if (now.value?.phase !== 'talking' || now.value.mood !== 'speaking') return
  shush()
  patch({ mood: 'listening', speaker: undefined })
  ear.pause(false)
  listenNow()
  stay()
}
export function again(): void { if (now.value?.phase === 'talking' && now.value.mood === 'listening') void turn(now.value) }
export function setMute(on: boolean): void {
  patch({ mute: on, hearing: '', failure: undefined })
  if (on) ear.stop()
  else { listenNow(); ear.pause(now.value?.mood !== 'listening') }
}
export const setSilent = (on: boolean): void => patch({ silent: on, failure: undefined })

/** 掛斷：接通前是取消或拒接。 */
export function hangUp(): Promise<void> {
  const phase = now.value?.phase
  return close(phase === 'talking' ? 'done' : phase === 'ringing' ? 'declined' : 'cancelled')
}
async function close(state: TalkCall['state']): Promise<void> {
  const call = now.value
  if (!call || call.phase === 'over') return
  silence()
  navigator.vibrate?.(0)
  shush()
  ear.stop()
  clearTimeout(quiet)
  calm = 0
  void lamp?.release().catch(() => {})
  lamp = undefined
  const rang = call.phase === 'ringing'
  patch({ phase: 'over', ended: state, hearing: '', speaker: undefined })
  if (!rang) playTone('end')
  // 他打來你沒接，畫面上沒有通話，不用停留。
  setTimeout(() => { if (now.value === call) now.value = undefined }, rang ? 0 : LINGER)
  try { await save(call, state) } catch (err) { forget(); console.warn('[call] save failed', err) }
}
