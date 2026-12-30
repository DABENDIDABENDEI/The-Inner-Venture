// 送達時間：幾個常用的、角色寫的時間（「3 天後」「2027-01-03 08:00」）、還有多久。
import { FAR, monthsOn } from '@/core/talk'

export const PRESETS = ['now', 'soon', 'morning', 'week', 'month', 'year', 'custom'] as const
export type Preset = (typeof PRESETS)[number]
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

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

/** 還有多久：最大的那個單位就好。 */
export function leftOf(at: number, now = Date.now()): { unit: 'soon' | 'minutes' | 'hours' | 'days'; n: number } {
  const ms = at - now
  if (ms < MINUTE) return { unit: 'soon', n: 0 }
  const minutes = Math.ceil(ms / MINUTE)
  if (minutes < 60) return { unit: 'minutes', n: minutes }
  if (minutes < 24 * 60) return { unit: 'hours', n: Math.round(minutes / 60) }
  return { unit: 'days', n: Math.round(ms / DAY) }
}
