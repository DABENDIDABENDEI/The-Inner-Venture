// 手機裡的時間：AI 寫的時間要落在這段期間內，不合理的就平均排開。
import { formatDateTime } from '@/core/i18n'

const HOUR = 3_600_000
/** 第一次寫最近一週的；之後從上次更新接著寫。 */
const FIRST = 7 * 24 * HOUR
export const sinceOf = (madeAt: number | undefined, now: number): number => Math.max(now - FIRST, Math.min(madeAt ?? 0, now - HOUR))

/** 「2026-12-29 23:40」，年份可以不寫。 */
export function readTime(raw: unknown, now: number): number | undefined {
  const found = typeof raw === 'string' && /(?:(\d{4})[-/.])?(\d{1,2})[-/.](\d{1,2})[T\s]+(\d{1,2})[:：](\d{2})/.exec(raw)
  if (!found) return
  const [, y, ...rest] = found
  const [m, d, h, min] = rest.map(Number)
  const at = new Date(Number(y ?? new Date(now).getFullYear()), m - 1, d, h, min).getTime()
  // 一月初寫十二月的事，沒寫年份就是去年。
  return !y && at > now ? new Date(at).setFullYear(new Date(at).getFullYear() - 1) : at
}
export const within = (at: number | undefined, from: number, now: number): at is number => at !== undefined && at >= from && at <= now
/** 第 i 個（共 n 個），由舊到新平均排開。 */
export const spread = (i: number, n: number, from: number, now: number): number => Math.round(from + ((now - from) * (i + 1)) / (n + 1))

const two = (n: number): string => String(n).padStart(2, '0')
/** 給 AI 看的時間，和它要寫的格式一樣。 */
export function stampOf(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`
}
export const timeText = (at: number): string => formatDateTime(new Date(at))
const DAY = 24 * HOUR
const midnight = (at: number): number => new Date(at).setHours(0, 0, 0, 0)
/** 從那天算起，今天是第幾天（當天是 1）。 */
export const dayOf = (since: number, now = Date.now()): number => Math.max(1, Math.round((midnight(now) - midnight(since)) / DAY) + 1)
/** 照日子分組，順序照原本的。 */
export function byDay<T extends { at: number }>(rows: T[]): { day: number; rows: T[] }[] {
  const days = new Map<number, T[]>()
  for (const r of rows) days.set(midnight(r.at), [...days.get(midnight(r.at)) ?? [], r])
  return [...days].map(([day, list]) => ({ day, rows: list }))
}
