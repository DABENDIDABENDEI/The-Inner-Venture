// AI 寫的手機內容整理成資料。格式不對的那幾筆丟掉，和你的聊天不收（那邊用真的聊天記錄）。
import { cleanText, looseJson, looseRows, type LooseRow } from '@/core/ai'
import type { ChatLine, Lock, PhoneNews } from '../types'
import { same } from './merge'
import { readTime, spread, within } from './when'

export interface Span { from: number; now: number }
/** 備忘錄要留著換行。 */
const longText = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, max) : '')

/** 四位數字才算；提示裡直接寫出密碼的話遮掉。 */
export function readLock(code: unknown, hint: unknown): Lock | undefined {
  const digits = String(code ?? '').trim()
  return /^\d{4}$/.test(digits) ? { code: digits, hint: cleanText(hint, 60).replaceAll(digits, '····') } : undefined
}

/** 照寫的時間；沒寫、寫錯或不在這段期間內的，按順序排開。 */
function timed<T>(rows: LooseRow[], { from, now }: Span, read: (r: LooseRow) => T | undefined): (T & { at: number })[] {
  const good = rows.flatMap((r) => { const item = read(r); return item ? [{ item, at: readTime(r.at, now) }] : [] })
  return good.map(({ item, at }, i) => ({ ...item, at: within(at, from, now) ? at : spread(i, good.length, from, now) }))
}

const lineOf = (r: LooseRow): ChatLine[] => {
  const text = cleanText(r.text, 200)
  return text ? [{ from: r.me === true || r.me === 'true' ? 'him' : 'them', text }] : []
}

export function parsePhone(raw: string, span: Span, user: string): PhoneNews {
  const data = looseJson(raw)
  const locked = (data.lock ?? {}) as LooseRow
  const lock = readLock(locked.code, locked.hint)
  return {
    ...(lock ? { lock } : {}),
    memos: timed(looseRows(data.memos).slice(0, 6), span, (r) => {
      const title = cleanText(r.title, 40)
      return title ? { title, body: longText(r.body, 600), ...(r.pin === true ? { pinned: true } : {}) } : undefined
    }),
    shots: timed(looseRows(data.photos).slice(0, 8), span, (r) => {
      const what = cleanText(r.what, 80)
      const note = cleanText(r.note, 80)
      return what ? { what, ...(note ? { note } : {}) } : undefined
    }),
    visits: timed(looseRows(data.web).slice(0, 12), span, (r) => {
      const text = cleanText(r.text, 100)
      return text ? { kind: r.kind === 'page' ? 'page' as const : 'search' as const, text } : undefined
    }),
    chats: timed(looseRows(data.chats).slice(0, 6), span, (r) => {
      const name = cleanText(r.name, 20)
      const lines = looseRows(r.lines).slice(0, 20).flatMap(lineOf)
      return name && lines.length && !same(name, user) ? { name, lines } : undefined
    }),
  }
}
export const isEmpty = (n: PhoneNews): boolean => !n.memos.length && !n.shots.length && !n.visits.length && !n.chats.length
