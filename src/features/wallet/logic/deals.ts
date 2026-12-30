// 紅包怎麼分、誰付錢、誰拿到、哪些還沒收。純函式。
import type { Deal, Take } from '../types'
import { ALL } from '../types'

export const DAY = 86_400_000
/** 紅包和轉帳過這麼久沒收就退回。禮物會一直等著。 */
export const LATE = DAY
const MOST = 9_999_999

/** 「¥5.20」「5.2元」「1,314」讀成分；讀不出來、0 或太大的是 undefined。 */
export function readCents(text: string): number | undefined {
  const n = /\d+(?:\.\d+)?/.exec(text.replace(/[,，]/g, ''))?.[0]
  const cents = n ? Math.round(Number(n) * 100) : 0
  return cents >= 1 && cents <= MOST ? cents : undefined
}
export const yuan = (cents: number): string => (Math.abs(cents) / 100).toFixed(2)

/** 拼手氣：每次最多拿剩下平均的兩倍，最後一位拿剩下的。even：平分，除不盡的給前面幾位。每份至少一分。 */
export function split(cents: number, parts: number, even = false, dice: () => number = Math.random): number[] {
  if (even) return Array.from({ length: parts }, (_, i) => Math.floor(cents / parts) + (i < cents % parts ? 1 : 0))
  let left = cents
  return Array.from({ length: parts }, (_, i) => {
    const rest = parts - i
    const got = rest === 1 ? left : Math.min(left - (rest - 1), Math.max(1, Math.round(dice() * (left / rest) * 2)))
    left -= got
    return got
  })
}
/** 打亂順序。 */
export function shuffle<T>(list: T[], dice: () => number = Math.random): T[] {
  return list.map((x) => ({ x, n: dice() })).sort((a, b) => a.n - b.n).map(({ x }) => x)
}

export const payerOf = (d: Deal): string => (d.ask ? d.to : d.from)
/** 收到的人。 */
export const ownerOf = (d: Deal): string => (d.ask ? d.from : d.to)
export const partsOf = (d: Deal): number => d.parts ?? 1
/** 現在已經領走的。 */
export const taken = (d: Deal, now = Date.now()): Take[] => d.takes.filter((x) => x.at <= now)
export const isOpen = (d: Deal): boolean => !d.state
export const hidden = (d: Deal): boolean => !!d.dueAt && !d.arrived
/** 這一位還能不能領。 */
export const canTake = (d: Deal, who: string): boolean => isOpen(d) && !hidden(d) && d.from !== who && (d.to === who || (d.to === ALL && !d.takes.some((x) => x.who === who) && d.takes.length < partsOf(d)))
/** 等著這一位收的，舊的在前。 */
export const waitingFor = (deals: Deal[], who: string, chatId?: string): Deal[] => deals.filter((d) => canTake(d, who) && d.to === who && (!chatId || d.chatId === chatId)).sort((a, b) => a.at - b.at)
/** 群紅包剩下的錢。 */
export const leftIn = (d: Deal): number => d.cents - d.takes.reduce((n, x) => n + x.cents, 0)
/** 手氣最佳：兩位以上、領完了才算。 */
export function luckiest(d: Deal, now = Date.now()): string | undefined {
  const rows = taken(d, now)
  if (partsOf(d) < 2 || rows.length < partsOf(d)) return
  const best = rows.reduce((a, b) => (b.cents > a.cents ? b : a))
  return rows.every((x) => x.cents === best.cents) ? undefined : best.who
}
/** 收到、已經拆開的禮物。 */
export const isGiftOf = (d: Deal, who: string): boolean => d.kind === 'gift' && d.state === 'done' && ownerOf(d) === who
