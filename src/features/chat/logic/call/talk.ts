// 通話裡的一來一往：把電話裡說過的話接在聊天記錄後面，問他接下來說什麼，邊寫邊念。
import { AiError, aiReady } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { knownTags, parseReply } from '@/core/links'
import { askReply, contextFor, type PromptContext } from '@/core/prompt'
import { sentences, spoken } from '@/core/voice'
import { wording } from '@/core/wording'
import { i18n } from '@/core/i18n'
import type { ChatRepo } from '../../data/repo'
import { sampleReply } from '../../data/samples'
import type { ChatContact, ChatMessage } from '../../types'
import { toMessages } from '../speak'
import { openMouth, type Mouth } from './mouth'
import { now, patch, type CallNow } from './state'

/** 電話裡不能做的：傳語音、再打一通、拍一拍。 */
const ASIDE = { 'chat/voice': false, 'chat/call': false, 'chat/poke': false }
/** 掛斷只是一個記號，寫成 <hangup/>、<hangup></hangup> 或只有一半都算。 */
const HANG = /<\/?hangup\s*\/?>/gi
const DECLINE = 'decline'
const read = (raw: string): ReturnType<typeof parseReply> => parseReply(raw.replace(HANG, ''), [...knownTags(), DECLINE])
const oneLine = (raw: string, names: string[]): string => names.reduce((text, name) => text.replace(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[：:]`, 'gm'), ''), read(raw).text)

async function contextOf(call: CallNow, note?: string): Promise<{ ctx: PromptContext; contact: ChatContact }> {
  const thread = await (await loadRepo<ChatRepo>('chat')).getThread(call.chatId)
  if (!thread) throw new Error('Unknown conversation')
  const contact = { ...thread.contact, links: { ...thread.contact.links, ...ASIDE } }
  const { user } = call
  const at = Date.now()
  // 為什麼打來：約好時寫的原因；馬上打的沒有寫，第一句話就是原因。
  const start = call.phase === 'dialing' ? wording('chat.call.dialed', { user })
    : call.by === 'me' ? wording('chat.call.opened', { user }) : wording('chat.call.answered', { user, text: call.why || call.opening || '' })
  const talk = [{ me: true, text: start }, ...call.lines, ...(note ? [{ me: true, text: note }] : [])]
  const messages: ChatMessage[] = [...thread.messages, ...talk.map((l, i): ChatMessage => ({ id: `call-${i}`, from: l.me ? 'me' : 'them', text: l.text, at }))]
  return { ctx: await contextFor({ contact, messages }, true), contact }
}

/** 沒設定 API 時的示範。 */
const sample = async (call: CallNow): Promise<string> => {
  await new Promise((r) => { setTimeout(r, 1400) })
  return call.lines.length ? sampleReply(call.lines.length) : i18n.global.t('chat.call.sample')
}

interface Round { abort: AbortController; mouth: Mouth }
let round: Round | undefined
/** 停下他正在想、正在說的。說出口的留著。 */
export function shush(): void {
  round?.abort.abort()
  round?.mouth.shut()
  round = undefined
}

export interface Said { hang: boolean; decline?: string }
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
function speaker(mouth: Mouth, names: string[], onFirst?: Options['onFirst']) {
  let sent = 0
  let gate: Promise<void> | undefined
  const out = { began: false, speak }
  function speak(raw: string, all = false): void {
    const { done, rest } = sentences(oneLine(raw, names))
    const list = all && spoken(rest) ? [...done, rest.trim()] : done
    for (const sentence of list.slice(sent).filter(spoken)) {
      if (!out.began) { out.began = true; gate = onFirst?.() }
      mouth.add(sentence, gate)
    }
    sent = Math.max(sent, list.length)
  }
  return out
}
function ask(call: CallNow, ctx: PromptContext, signal: AbortSignal, onText: (raw: string) => void): Promise<string> {
  const { user } = call
  const also = [wording('chat.call.rule', { char: ctx.variables.char, user }), ...(call.phase === 'dialing' ? [wording('chat.call.pick', { user })] : [])].join('\n')
  return aiReady.value ? askReply(ctx, { signal, also, onText }) : sample(call)
}

/** 請他說下一段，念完才結束；被打斷就回傳 undefined。 */
export async function respond(call: CallNow, { note, ready, onFirst, onFail }: Options): Promise<Said | undefined> {
  shush()
  const line = { text: '' }
  const abort = new AbortController()
  const mouth = openMouth({ who: call.contact.characterId, silent: () => call.silent, onFail, onSay: (sentence) => {
    if (!line.text) call.lines.push(line)
    line.text += sentence
    patch({ mood: 'speaking' })
  } })
  const mine: Round = { abort, mouth }
  round = mine
  patch({ mood: 'thinking', failure: undefined })
  const { ctx, contact } = await contextOf(call, note)
  if (round !== mine) return
  const voice = speaker(mouth, [ctx.variables.char, contact.name].filter(Boolean), onFirst)
  const raw = ready ?? await ask(call, ctx, abort.signal, (text) => { if (round === mine) voice.speak(text) })
  if (round !== mine) return
  const { found } = read(raw)
  const decline = call.phase === 'dialing' && !voice.began && found.find((f) => f.tag === DECLINE)?.text
  if (decline) return { hang: true, decline }
  voice.speak(raw, true)
  if (!voice.began) throw new AiError('empty')
  await act(call, found.filter((f) => f.tag !== DECLINE), contact, ctx)
  await mouth.done()
  return round === mine ? { hang: raw.search(HANG) >= 0 } : undefined
}

/** 講電話時順手做的事：記在這通電話下面。 */
async function act(call: CallNow, found: { tag: string; text: string }[], contact: ChatContact, ctx: PromptContext): Promise<void> {
  if (!found.length) return
  const made = await toMessages({ lines: [], found }, contact, ctx, 'call')
  call.did.push(...made.flatMap((m) => m.did ?? []))
  call.extras.push(...made.filter((m) => m.share || m.event))
  if (now.value === call) patch({})
}
