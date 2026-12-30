// 送達時間：幾個常用的、角色寫的時間（「3 天後」「2027-01-03 08:00」）、還有多久。
export const PRESETS = ['now', 'soon', 'morning', 'week', 'month', 'year', 'custom'] as const
export type Preset = (typeof PRESETS)[number]
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
/** 最久十年。 */
const FAR = 3660 * DAY

/** 幾個月以後的同一天；那個月沒有那一天就是月底。 */
function monthsOn(now: number, n: number): number {
  const d = new Date(now)
  const day = d.getDate()
  d.setMonth(d.getMonth() + n, 1)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return d.getTime()
}
export function presetAt(p: Exclude<Preset, 'custom'>, now = Date.now()): number {
  if (p === 'now') return now
  if (p === 'soon') return now + HOUR
  if (p === 'week') return now + 7 * DAY
  if (p === 'month') return monthsOn(now, 1)
  if (p === 'year') return monthsOn(now, 12)
  const d = new Date(now)
  d.setDate(d.getDate() + 1)
  return d.setHours(8, 0, 0, 0)
}
/** 自己選的日期和時間；過去的、太遠的不算。 */
export function customAt(date: string, time: string, now = Date.now()): number | undefined {
  const at = new Date(`${date}T${time || '08:00'}`).getTime()
  return Number.isNaN(at) || at < now - MINUTE || at > now + FAR ? undefined : at
}

const UNITS: [RegExp, (now: number, n: number) => number][] = [
  [/分[钟鐘]?/, (now, n) => now + n * MINUTE], [/小?[时時]|钟头|鐘頭/, (now, n) => now + n * HOUR], [/[天日]/, (now, n) => now + n * DAY],
  [/[周週]|星期|[礼禮]拜/, (now, n) => now + n * 7 * DAY], [/月/, monthsOn], [/年/, (now, n) => monthsOn(now, n * 12)],
]
const NUMBERS: Record<string, number> = { 半: 0.5, 一: 1, 两: 2, 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
/** 讀角色寫的時間；看不懂或已經過了就是 undefined。 */
export function readWhen(said: string, now = Date.now()): number | undefined {
  const text = said.trim()
  const exact = /(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T\s]*(\d{1,2})[:：](\d{2}))?/.exec(text)
  if (exact) {
    const [y, m, d, h = 8, min = 0] = exact.slice(1).map((x) => (x === undefined ? undefined : Number(x)))
    const at = new Date(y!, m! - 1, d, h, min).getTime()
    return Number.isNaN(at) || at < now || at > now + FAR ? undefined : at
  }
  const later = /(\d+|[半一两兩二三四五六七八九十])\s*[个個]?\s*(.{1,3}?)\s*[以之]?[后後]/.exec(text)
  const unit = later && UNITS.find(([r]) => r.test(later[2]))
  if (unit) {
    const at = unit[1](now, NUMBERS[later[1]] ?? Number(later[1]))
    return at > now + FAR ? undefined : at
  }
  const day = /明天|明早|明晚/.test(text) ? 1 : /[后後]天/.test(text) ? 2 : /今天|今晚/.test(text) ? 0 : undefined
  if (day === undefined) return
  const d = new Date(now)
  d.setDate(d.getDate() + day)
  const clock = /(\d{1,2})[:：](\d{2})/.exec(text)
  d.setHours(clock ? Number(clock[1]) : /晚/.test(text) ? 21 : 8, clock ? Number(clock[2]) : 0, 0, 0)
  return d.getTime() < now ? undefined : d.getTime()
}

/** 還有多久：最大的那個單位就好。 */
export function leftOf(at: number, now = Date.now()): { unit: 'soon' | 'minutes' | 'hours' | 'days'; n: number } {
  const ms = at - now
  if (ms < MINUTE) return { unit: 'soon', n: 0 }
  const minutes = Math.ceil(ms / MINUTE)
  if (minutes < 60) return { unit: 'minutes', n: minutes }
  if (minutes < 24 * 60) return { unit: 'hours', n: Math.round(minutes / 60) }
  return { unit: 'days', n: Math.round(ms / DAY) }
}
