// 日期用「第幾天」的整數來加減，存檔和網址用 YYYY-MM-DD。不受時區和夏令時間影響。
const DAY = 86_400_000

export const toNum = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY)
}
export const toKey = (n: number): string => new Date(n * DAY).toISOString().slice(0, 10)

export function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
export const todayKey = (now = new Date()): string => dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate())
/** 網址裡的日期可能沒補零；不是日期就沒有。 */
export function readDate(value: unknown): string | undefined {
  const [, y, m, d] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value ?? '')) ?? []
  if (!y) return undefined
  const key = dateKey(Number(y), Number(m), Number(d))
  return toKey(toNum(key)) === key ? key : undefined
}
/** 「2026-12-05」→「12/5」 */
export const shortDate = (key: string): string => key.split('-').slice(1).map(Number).join('/')
