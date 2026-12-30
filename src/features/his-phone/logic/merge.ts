// 把多出來的內容放進手機：已經有的不重複，同標題的備忘錄和同一個人的聊天接著改，太舊的拿掉。純函式，直接改傳進來的那份。
import { newId } from '@/core/storage'
import { hashOf } from '@/core/scenes'
import type { ChatLine, HisAppId, Lock, Memo, PhoneNews, PhoneRow } from '../types'

export type StoredMemo = Memo & { characterId: string }
const MAX = { memos: 40, shots: 60, visits: 60, chats: 10, lines: 60 }

/** 標點、空白和大小寫不同也算同一件事。 */
const bare = (s: string): string => s.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '') || s.trim()
export const same = (a: string, b: string): boolean => bare(a) === bare(b)
const byTime = (a: { at?: number }, b: { at?: number }): number => (b.at ?? 0) - (a.at ?? 0)

/** 置頂的在最前面，再來是新的。 */
export const sortMemos = <T extends Memo>(memos: T[]): T[] => [...memos].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || byTime(a, b))

/** 回傳有沒有真的改到。內容一樣的不重複寫；同標題的改成新的內容。 */
export function putMemo(rows: StoredMemo[], characterId: string, memo: Omit<Memo, 'id'>): boolean {
  const mine = rows.filter((m) => m.characterId === characterId)
  if (mine.some((m) => (memo.body ? same(m.body, memo.body) : same(m.title, memo.title)))) return false
  const old = mine.find((m) => same(m.title, memo.title))
  if (old) {
    Object.assign(old, { body: memo.body, at: memo.at, pinned: old.pinned || memo.pinned, date: undefined })
    return true
  }
  rows.push({ ...memo, id: newId(), characterId })
  const extra = sortMemos([...mine, rows.at(-1)!]).filter((m) => !m.pinned).slice(MAX.memos)
  for (const m of extra) rows.splice(rows.indexOf(m), 1)
  return true
}

/** 新的在最前面。 */
function put<T extends { id: string; at: number }>(list: T[], item: Omit<T, 'id'>, isSame: (x: T) => boolean, max: number): boolean {
  if (list.some(isSame)) return false
  list.push({ ...item, id: newId() } as T)
  list.sort(byTime)
  list.splice(max)
  return true
}
export const putShot = (row: PhoneRow, shot: PhoneNews['shots'][number]): boolean => put(row.shots, shot, (x) => same(x.what, shot.what), MAX.shots)
export const putVisit = (row: PhoneRow, visit: PhoneNews['visits'][number]): boolean => put(row.visits, visit, (x) => same(x.text, visit.text), MAX.visits)

const equal = (a: ChatLine, b: ChatLine): boolean => a.from === b.from && same(a.text, b.text)
/** 接著聊時，前面常會把上次最後幾句再抄一遍，拿掉。 */
function unsaid(old: ChatLine[], lines: ChatLine[]): ChatLine[] {
  for (let n = Math.min(old.length, lines.length); n > 0; n--) {
    if (old.slice(-n).every((l, i) => equal(l, lines[i]))) return lines.slice(n)
  }
  return lines.every((l) => old.some((o) => equal(o, l))) ? [] : lines
}
/** 同一個人就接著聊，不是新的一段。 */
export function putChat(row: PhoneRow, chat: PhoneNews['chats'][number]): boolean {
  const old = row.chats.find((c) => same(c.name, chat.name))
  if (!old) return put(row.chats, { ...chat, seed: hashOf(chat.name) }, () => false, MAX.chats)
  const more = unsaid(old.lines, chat.lines)
  if (!more.length) return false
  old.lines = [...old.lines, ...more].slice(-MAX.lines)
  old.at = Math.max(old.at, chat.at)
  row.chats.sort(byTime)
  return true
}

/** 回傳有沒有改到。提示變了也算。 */
export function putLock(row: PhoneRow, lock?: Lock): boolean {
  if (row.lock?.code === lock?.code && (!lock || row.lock?.hint === lock.hint)) return false
  if (lock) row.lock = lock
  else delete row.lock
  return true
}

export const markFresh = (row: PhoneRow, app: HisAppId): void => { row.fresh = [...new Set([...row.fresh ?? [], app])] }
