// 天氣的時間都是那個城市的當地時間，寫成「2026-12-28T14:00」，比大小用字串就好。
import type { DayWeather, Forecast, HourWeather } from '../types'

/** 那個城市現在的時間。 */
export const localNow = (offset: number, now = Date.now()): string => new Date(now + offset * 1000).toISOString().slice(0, 16)

/** 今天和之後的。 */
export function daysAhead(f: Pick<Forecast, 'days' | 'offset'>, now = Date.now()): DayWeather[] {
  const today = localNow(f.offset, now).slice(0, 10)
  return f.days.filter((d) => d.date >= today)
}

/** 從這個小時開始的。 */
export function hoursAhead(f: Pick<Forecast, 'hours' | 'offset'>, now = Date.now()): HourWeather[] {
  const hour = localNow(f.offset, now).slice(0, 13)
  return f.hours.filter((h) => h.time.slice(0, 13) >= hour)
}

/** 「2026-12-28T06:38」→「06:38」 */
export const clockOf = (time: string): string => time.slice(11, 16)

export const deg = (n: number): string => `${Math.round(n)}°`
/** 不到 1% 的不寫。 */
export const percent = (n?: number): string => (n ? `${n}%` : '')
