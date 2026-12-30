// 通話裡的一來一往：把電話裡說過的話接在聊天記錄後面，問他接下來說什麼，邊寫邊念。一對一和群通話都走這裡。
import { AiError, aiReady } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { askReply, contextFor, type PromptContext } from '@/core/prompt'
import { spoken } from '@/core/voice'
import { wording } from '@/core/wording'
import { i18n } from '@/core/i18n'
import type { ChatRepo } from '../../data/repo'
import { sampleReply } from '../../data/samples'
import type { ChatContact, ChatMessage } from '../../types'
import { toMessages } from '../speak'
import { openMouth, type Mouth } from './mouth'
import { absent, cut, DECLINE, HANG, LEAVE, pitchOf, readLeave, readTalk, type Seat } from './seats'
import { now, patch, seat, type CallNow, type Line } from './state'

/** 電話裡不能做的：傳語音、再打一通、拍一拍。 */
const ASIDE = { 'chat/voice': false, 'chat/call': false, 'chat/poke': false }
const onLine = (seats: Seat[]): Seat[] => seats.filter((s) => s.state === 'here' || s.state === 'waiting')
const namesOf = (seats: Seat[]): string => seats.map((s) => s.name).join('、')

/** 電話怎麼開始的。約好時寫的原因；馬上打的沒有寫，第一句話就是原因。 */
function startOf({ phase, by, user, why, opening, seats, caller }: CallNow): string {
  const text = why || opening || ''
  if (seats) {
    if (phase === 'dialing') return wording('chat.call.groupDialed', { user })
    return by === 'me' ? wording('chat.call.groupOpened', { user }) : wording('chat.call.groupAnswered', { name: seats.find((s) => s.id === caller)?.name ?? '', user, text })
  }
  if (phase === 'dialing') return wording('chat.call.dialed', { user })
  return by === 'me' ? wording('chat.call.opened', { user }) : wording('chat.call.answered', { user, text })
}
/** 最後交代的：怎麼說話、要不要接、誰不在電話裡。 */
function rules(call: CallNow, char: string): string {
  const { user, seats } = call
  const dialing = call.phase === 'dialing'
  if (!seats) return [wording('chat.call.rule', { char, user }), ...(dialing ? [wording('chat.call.pick', { user })] : [])].join('\n')
  const gone = absent(seats)
  return [
    wording('chat.call.groupRule', { names: namesOf(onLine(seats)) || namesOf(seats), user }),
    ...(gone.length ? [wording('chat.call.absent', { names: namesOf(gone) })] : []),
    ...(dialing ? [wording('chat.call.groupPick', { user })] : []),
  ].join('\n')
}

async function contextOf(call: CallNow, note?: string): Promise<{ ctx: PromptContext; contact: ChatContact }> {
  const thread = await (await loadRepo<ChatRepo>('chat')).getThread(call.chatId)
  if (!thread) throw new Error('Unknown conversation')
  const contact = { ...thread.contact, links: { ...thread.contact.links, ...ASIDE } }
  const at = Date.now()
  // 交代情況的（電話怎麼開始的、剛發生的事）不是誰說的話，群聊裡前面不寫名字。
  const talk: (Line & { aside?: boolean })[] = [{ me: true, aside: true, text: startOf(call) }, ...call.lines, ...(note ? [{ me: true, aside: true, text: note }] : [])]
  const messages: ChatMessage[] = [...thread.messages, ...talk.map((l, i): ChatMessage => ({ id: `call-${i}`, from: l.me ? 'me' : 'them', text: l.text, at, ...(l.who ? { who: l.who } : {}) }))]
  const ctx = await contextFor({ contact, messages }, true)
  const asides = new Map<string, string>(talk.flatMap((l, i) => (l.aside ? [[`call-${i}`, l.text] as const] : [])))
  return { ctx: { ...ctx, history: ctx.history.map((h) => ({ ...h, content: asides.get(h.id) ?? h.content })) }, contact }
}

/** 沒設定 API 時的示範。群通話由兩位各說一句。 */
async function sample({ lines, seats }: CallNow): Promise<string> {
  await new Promise((r) => { setTimeout(r, 1400) })
  const n = lines.length
  const t = i18n.global.t
  if (!seats) return n ? sampleReply(n) : t('chat.call.sample')
  return onLine(seats).slice(0, 2).map((s, i) => `${s.name}：${n || i ? sampleReply(n + i) : t('chat.call.sampleGroup')}`).join('\n')
}

interface Round { abort: AbortController; mouth: Mouth }
let round: Round | undefined
/** 停下他正在想、正在說的。說出口的留著。 */
export function shush(): void {
  round?.abort.abort()
  round?.mouth.shut()
  round = undefined
}

/** declined：沒人接；decline 是他傳的那句話。 */
export interface Said { hang: boolean; declined?: boolean; decline?: string }
interface Options {
  /** 剛發生的事，例如你安靜了很久。 */
  note?: string
  /** 他早就想好要說的，不用再問。 */
  ready?: string
  /** 第一句要出口了。回傳的事做完才開口（撥號時用來接通）。 */
  onFirst?: () => Promise<void>
  onFail: (err: unknown) => void
}

/** 邊寫邊切成一句一句，交給嘴巴念。 */
function speaker(mouth: Mouth, contact: ChatContact, names: string[], user: string, onFirst?: Options['onFirst']) {
  let sent = 0
  let gate: Promise<void> | undefined
  const out = { began: false, speak }
  function speak(raw: string, all = false): void {
    const list = cut(readTalk(raw, contact, names, user, !all).rows, all)
    for (const sentence of list.slice(sent).filter((s) => spoken(s.text))) {
      if (!out.began) { out.began = true; gate = onFirst?.() }
      mouth.add(sentence, gate)
    }
    sent = Math.max(sent, list.length)
  }
  return out
}
const ask = (call: CallNow, ctx: PromptContext, signal: AbortSignal, onText: (raw: string) => void): Promise<string> =>
  (aiReady.value ? askReply(ctx, { signal, also: rules(call, ctx.variables.char), onText }) : sample(call))

/** 說出口的接在字幕上；換人說就另起一段。 */
function captions(call: CallNow): (sentence: { who?: string; text: string }) => void {
  let line: Line | undefined
  return ({ who, text }) => {
    if (!line || line.who !== who) { line = { text: '', ...(who ? { who } : {}) }; call.lines.push(line) }
    line.text += text
    seat(who, 'here')
    patch({ mood: 'speaking', speaker: who })
  }
}

/** 誰沒接、誰先走了。留的那句話等掛斷後放進群裡。 */
function depart(call: CallNow, texts: string[], contact: ChatContact, dialing: boolean): void {
  for (const text of texts) {
    const gone = readLeave(text, contact.members ?? [])
    const at = call.seats?.find((s) => s.id === gone?.who)
    if (!gone || !at) continue
    seat(gone.who, dialing && at.state === 'waiting' ? 'away' : 'left')
    if (gone.text) call.extras.push({ from: 'them', who: gone.who, text: gone.text })
  }
}

/** 請他說下一段，念完才結束；被打斷就回傳 undefined。 */
export async function respond(call: CallNow, { note, ready, onFirst, onFail }: Options): Promise<Said | undefined> {
  shush()
  const dialing = call.phase === 'dialing'
  const abort = new AbortController()
  const mouth = openMouth({ who: call.contact.characterId, pitch: call.seats && ((who) => pitchOf(call.seats, who)), silent: () => call.silent, onFail, onSay: captions(call) })
  const mine: Round = { abort, mouth }
  round = mine
  patch({ mood: 'thinking', failure: undefined, speaker: undefined })
  const { ctx, contact } = await contextOf(call, note)
  if (round !== mine) return
  const names = [ctx.variables.char, contact.name].filter(Boolean)
  const voice = speaker(mouth, contact, names, call.user, onFirst)
  const raw = ready ?? await ask(call, ctx, abort.signal, (text) => { if (round === mine) voice.speak(text) })
  if (round !== mine) return
  const { found } = readTalk(raw, contact, names, call.user)
  const leaves = found.filter((f) => f.tag === LEAVE).map((f) => f.text)
  const decline = dialing && !voice.began && found.find((f) => f.tag === DECLINE)?.text
  if (decline) return { hang: true, declined: true, decline }
  voice.speak(raw, true)
  if (!voice.began) {
    if (!leaves.length) throw new AiError('empty')
    depart(call, leaves, contact, dialing)
    if (dialing) return { hang: true, declined: true }
  }
  await act(call, found.filter((f) => f.tag !== DECLINE && f.tag !== LEAVE), contact, ctx)
  await mouth.done()
  if (round !== mine) return
  if (voice.began) depart(call, leaves, contact, dialing)
  return { hang: raw.search(HANG) >= 0 || call.seats?.every((s) => s.state === 'away' || s.state === 'left') === true }
}

/** 講電話時順手做的事：記在這通電話下面。 */
async function act(call: CallNow, found: { tag: string; text: string; who?: string }[], contact: ChatContact, ctx: PromptContext): Promise<void> {
  if (!found.length) return
  const made = await toMessages({ lines: [], found }, contact, ctx, 'call')
  call.did.push(...made.flatMap((m) => m.did ?? []))
  call.extras.push(...made.filter((m) => m.share || m.event))
  if (now.value === call) patch({})
}
