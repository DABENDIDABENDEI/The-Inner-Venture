// 陪伴第幾天：開始那天算第 1 天，過了半夜就多一天。純函式。
import type { ChatContact, ChatMessage } from '../types'

const DAY = 86_400_000
const SPECIAL = [52, 520, 1314]
const YEAR = 365
const midnight = (at: number): number => new Date(at).setHours(0, 0, 0, 0)

/** 一天一個名字，照手機的時區。 */
export const dayOf = (at: number): string => { const d = new Date(at); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }

/** 同一個字串每次都一樣、差一個字就差很多的亂數，0 到 1。用「誰＋哪一天」當字串，每天的時間才會真的不同。 */
export function luckOf(text: string): number {
  let n = 2166136261
  for (const ch of text) n = Math.imul(n ^ ch.codePointAt(0)!, 16777619)
  n = Math.imul(n ^ (n >>> 15), 2246822507)
  n = Math.imul(n ^ (n >>> 13), 3266489909)
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32
}
/** 記過的日子優先，沒記過就用現存的第一句話。 */
export const sinceOf = (contact: ChatContact, messages: ChatMessage[]): number | undefined => contact.since ?? messages[0]?.at

export function dayCount(since: number, now = Date.now()): number {
  return Math.max(1, Math.round((midnight(now) - midnight(since)) / DAY) + 1)
}
/** 今天或接下來最近的紀念日：52、每一百天、每一年、520、1314。left 是 0 就是今天。 */
export function nextMark(day: number): { day: number; left: number } {
  const mark = Math.min(Math.ceil(day / 100) * 100, Math.ceil(day / YEAR) * YEAR, ...SPECIAL.filter((d) => d >= day))
  return { day: mark, left: mark - day }
}
/** 日期輸入框用的 YYYY-MM-DD，照手機的時區。 */
export function toInput(at: number): string {
  const d = new Date(at)
  return [String(d.getFullYear()).padStart(4, '0'), ...[d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0'))].join('-')
}
/** 沒填完或還沒到的日子不算數。 */
export function fromInput(text: string, now = Date.now()): number | undefined {
  const [, y, m, d] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) ?? []
  const at = y ? new Date(Number(y), Number(m) - 1, Number(d)).getTime() : NaN
  return Number.isNaN(at) || at > now || toInput(at) !== text ? undefined : at
}
