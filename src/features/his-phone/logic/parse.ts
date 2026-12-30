// AI 寫的手機內容整理成資料。格式不對的那幾筆丟掉，和你的聊天不收（那邊用真的聊天記錄）。
import { cleanText, looseJson, looseRows, type LooseRow } from '@/core/ai'
import { TONES, type ChatLine, type Draft, type Lock, type Look, type PhoneNews, type Tone, type Usage } from '../types'
import { same } from './merge'
import { readTime, spread, within } from './when'

export interface Span { from: number; now: number }
/** 備忘錄要留著換行。 */
const longText = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, max) : '')

/** 四位數字才算；還沒解開就看得到的字裡直接寫出密碼的話遮掉。 */
export function readLock(code: unknown, hint: unknown, more: LooseRow = {}): Lock | undefined {
  const digits = String(code ?? '').trim()
  if (!/^\d{4}$/.test(digits)) return
  const hide = (v: unknown): string => cleanText(v, 60).replaceAll(digits, '····')
  const open = cleanText(more.open, 80)
  const give = hide(more.give)
  return { code: digits, hint: hide(hint), ...(open ? { open } : {}), ...(give ? { give } : {}) }
}
const readTone = (v: unknown): Tone | undefined => TONES.find((t) => t === String(v ?? '').trim().toLowerCase())
export function readLook(r: LooseRow): Look | undefined {
  const tone = readTone(r.tone)
  const wall = cleanText(r.wall, 60)
  return tone || wall ? { ...(tone ? { tone } : {}), ...(wall ? { wall } : {}) } : undefined
}
function readDraft(r: LooseRow, now: number): Draft | undefined {
  const text = cleanText(r.text, 200)
  const old = (Array.isArray(r.old) ? r.old : []).map((x) => cleanText(x, 200)).filter(Boolean).slice(-4)
  return text ? { text, old, at: now } : undefined
}
/** 餘額，元。沒寫或看不懂就不改。 */
function balanceOf(v: unknown): { balance?: number } {
  const n = Math.round(Number(typeof v === 'string' ? v.replace(/[,，元]/g, '') : v ?? NaN) * 100) / 100
  return v !== '' && Number.isFinite(n) && n >= 0 && n < 1e9 ? { balance: n } : {}
}
const count = (v: unknown, max: number): number => Math.min(max, Math.max(0, Math.round(Number(v) || 0)))
function readUsage(r: LooseRow, now: number): Usage | undefined {
  const apps = looseRows(r.apps).slice(0, 6).flatMap((a) => {
    const name = cleanText(a.name, 12)
    const minutes = count(a.minutes, 1440)
    return name && minutes ? [{ name, minutes }] : []
  }).sort((a, b) => b.minutes - a.minutes)
  return apps.length ? { at: now, apps, pickups: count(r.pickups, 999), note: cleanText(r.note, 80) } : undefined
}

/** 照寫的時間；沒寫、寫錯或不在這段期間內的，按順序排開。 */
function timed<T>(rows: LooseRow[], { from, now }: Span, read: (r: LooseRow) => T | undefined): (T & { at: number })[] {
  const good = rows.flatMap((r) => { const item = read(r); return item ? [{ item, at: readTime(r.at, now) }] : [] })
  return good.map(({ item, at }, i) => ({ ...item, at: within(at, from, now) ? at : spread(i, good.length, from, now) }))
}

const lineOf = (r: LooseRow): ChatLine[] => {
  const text = cleanText(r.text, 200)
  const me = r.me === true || r.me === 'true'
  return text ? [{ from: me ? 'him' : 'them', text, ...(me && r.gone === true ? { gone: true } : {}) }] : []
}
/** 只寫幾分鐘，補上看起來像真的秒數。 */
function secondsIn(minutes: unknown): number {
  const m = Math.min(600, Math.max(0, Number(minutes) || 0))
  return m && Math.round(m * 60) + (Number.isInteger(m) ? (m * 17) % 50 : 0)
}
const objectAt = (v: unknown): LooseRow => (v && typeof v === 'object' ? v as LooseRow : {})
/** 只會出現一份的：密碼、桌布、草稿、使用時間。 */
function singles(data: LooseRow, now: number): Pick<PhoneNews, 'lock' | 'look' | 'draft' | 'usage'> {
  const locked = objectAt(data.lock)
  const lock = readLock(locked.code, locked.hint, locked)
  const look = readLook(objectAt(data.look))
  const draft = readDraft(objectAt(data.draft), now)
  const usage = readUsage(objectAt(data.usage), now)
  return { ...(lock ? { lock } : {}), ...(look ? { look } : {}), ...(draft ? { draft } : {}), ...(usage ? { usage } : {}) }
}

export function parsePhone(raw: string, span: Span, user: string): PhoneNews {
  const data = looseJson(raw)
  return {
    ...singles(data, span.now),
    memos: timed(looseRows(data.memos).slice(0, 6), span, (r) => {
      const title = cleanText(r.title, 40)
      return title ? { title, body: longText(r.body, 600), ...(r.pin === true ? { pinned: true } : {}) } : undefined
    }),
    shots: timed(looseRows(data.photos).slice(0, 8), span, (r) => {
      const what = cleanText(r.what, 80)
      const note = cleanText(r.note, 80)
      const secret = cleanText(r.secret, 120)
      const gone = secret ? Math.max(1, count(r.gone, 29)) : 0
      return what ? { what, ...(note ? { note } : {}), ...(gone ? { gone, secret } : {}) } : undefined
    }),
    songs: timed(looseRows(data.songs).slice(0, 6), span, (r) => {
      const name = cleanText(r.name, 60)
      return name ? { name, artist: cleanText(r.artist, 40) } : undefined
    }),
    bills: timed(looseRows(data.bills).slice(0, 8), span, (r) => {
      const what = cleanText(r.what, 40)
      const amount = Math.round(Number(r.amount) * 100) / 100
      return what && amount && Math.abs(amount) < 1e8 ? { what, amount } : undefined
    }),
    ...balanceOf(data.balance),
    calls: timed(looseRows(data.calls).slice(0, 5), span, (r) => {
      const name = cleanText(r.name, 20)
      const mail = cleanText(r.mail, 200)
      const out = r.out === true || r.out === 'true'
      return name && !same(name, user) ? { name, seconds: secondsIn(r.minutes), ...(out ? { out } : {}), ...(mail && !out ? { mail } : {}) } : undefined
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
export const isEmpty = (n: PhoneNews): boolean => !n.memos.length && !n.shots.length && !n.visits.length && !n.chats.length && !n.songs.length && !n.bills.length && !n.calls.length
