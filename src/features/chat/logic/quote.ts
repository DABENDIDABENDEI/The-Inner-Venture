// 引用某一句再回。你從訊息操作選；他在那句話前面寫 <quote>那句話開頭幾個字</quote>，這裡找出說的是哪一句。
import type { TalkQuote } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { ChatMessage } from '../types'
import { stickerTag } from './sticker'
import type { Turn } from './turns'

const MARK = '\u0003'
const WRITTEN = /<quote>([\s\S]*?)<\/quote>/gi
const HELD = new RegExp(`${MARK}([^${MARK}]*)${MARK}`)
const ALL = new RegExp(HELD.source, 'g')
/** 往回找多少則。 */
const BACK = 300

/** 一則訊息寫成一行：引用時顯示、找的時候比對。 */
export function gistOf(m: Pick<ChatMessage, 'text' | 'imageId' | 'sticker' | 'voice' | 'call' | 'share'>): string {
  const t = (key: string): string => i18n.global.t(`chat.${key}`)
  const kind = m.call ? t('call.tag') : m.voice ? t('voice.tag') : m.sticker ? stickerTag(m.sticker.name) : m.imageId ? t('image') : ''
  return [kind.trim(), m.text || m.share?.title].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
}
/** from 是你時記成 me；一對一裡他說的不用寫是誰。 */
export const quoteOf = (m: ChatMessage): TalkQuote => {
  const who = m.from === 'me' ? 'me' : m.who
  return { id: m.id, text: gistOf(m).slice(0, 200), ...(who ? { who } : {}) }
}

/** 引用先換成自成一行的記號。關掉這個動作、或敘述式的互動模式，就直接拿掉。 */
export const markQuotes = (raw: string, on: boolean): string =>
  raw.replace(WRITTEN, (_, said: string) => (on ? `\n${MARK}${said.replace(/\s+/g, ' ').trim()}${MARK}\n` : ''))

/** 記號算在接著說的那一句上；後面沒有話了，就算在前一句（open：還在寫，先等等看）。at：原本第幾句之後，現在是第幾句之後。 */
export function liftQuotes(lines: Turn[], open = false): { lines: Turn[]; at: (n: number) => number } {
  const out: Turn[] = []
  const before = [0]
  let cite: string | undefined
  for (const line of lines) {
    cite = HELD.exec(line.text)?.[1] ?? cite
    const text = line.text.replace(ALL, '').trim()
    if (text) {
      out.push({ ...line, text, ...(cite ? { cite } : {}) })
      cite = undefined
    }
    before.push(out.length)
  }
  const last = out.at(-1)
  if (cite && last && !open) last.cite ??= cite
  return { lines: out, at: (n) => before[n] ?? out.length }
}

const bare = (s: string): string => s.replace(/[\s\p{P}\p{S}]/gu, '').toLowerCase()
/** 他照抄的可能少了標點、只有開頭，或前面多寫了名字。同樣的話說過好幾次時，是最近的那次。 */
export function findQuoted(messages: ChatMessage[], cite: string): ChatMessage | undefined {
  const recent = messages.slice(-BACK).filter((m) => !m.event && !m.steps).reverse()
  const wants = [cite, cite.replace(/^[^：:]{1,24}[：:]/, '')].map(bare).filter(Boolean)
  for (const want of new Set(wants)) {
    const found = recent.find((m) => bare(gistOf(m)).includes(want))
    if (found) return found
  }
}
/** 群聊裡引用的常常是別人剛剛（同一次回覆）說的。那句還沒存，沒有 id，跳過去時用內容找。 */
function justSaid(lines: Turn[], i: number, cite: string): TalkQuote | undefined {
  const said = lines.slice(0, i).filter((l) => l.who && l.who !== lines[i].who && l.text)
  const found = findQuoted(said.map((l, n) => ({ id: String(n), from: 'them', text: l.text, at: 0 })), cite)
  return found && { id: '', who: said[Number(found.id)].who, text: found.text.slice(0, 200) }
}
/** 找不到是哪一句就不引用，話照樣留著。 */
export const settleQuotes = (lines: Turn[], messages: ChatMessage[]): Turn[] => lines.map(({ cite, ...line }, i) => {
  const found = cite && findQuoted(messages, cite)
  const quote = cite && (justSaid(lines, i, cite) ?? (found && quoteOf(found)))
  return quote ? { ...line, quote } : line
})
/** 引用的是第幾則；原本那句不在了是 -1。 */
export const placeOf = (messages: ChatMessage[], { id, text }: TalkQuote): number =>
  (id ? messages.findIndex((m) => m.id === id) : messages.map((m) => gistOf(m).startsWith(text)).lastIndexOf(true))
