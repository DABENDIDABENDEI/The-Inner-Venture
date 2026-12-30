// 什麼時候該提醒：計劃照自己選的提前多久，經期在來之前幾天的早上。
import type { Task } from '../types'
import type { Run } from './cycle'
import { toKey, toNum, todayKey } from './dates'
import { occursOn } from './repeat'

/** 提前幾分鐘。 */
export const LEADS = [0, 10, 60, 1440] as const
export type Lead = (typeof LEADS)[number]
export const PERIOD_LEADS = [0, 1, 2, 3] as const
/** 沒填時間的計劃和經期，當天早上幾點提醒。 */
export const MORNING = '09:00'
const MINUTE = 60_000

export interface Reminder { kind: 'task' | 'period'; at: number; name?: string; date: string; time?: string; /** 哪位角色約的 */ by?: string }

const momentOf = (date: string, time = MORNING): number => {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm).getTime()
}

/** from 之後到 to 為止該提醒的，早的在前面。 */
export function dueTasks(tasks: Task[], from: number, to: number): Reminder[] {
  const first = toNum(todayKey(new Date(from)))
  // 最多提前一天，所以多看兩天。
  const days = Array.from({ length: toNum(todayKey(new Date(to))) - first + 3 }, (_, i) => toKey(first + i))
  return tasks.filter((k) => k.remind !== undefined).flatMap((k) => days.flatMap((date): Reminder[] => {
    if (!occursOn(k, date) || (k.repeat ? k.doneOn?.includes(date) : k.done)) return []
    const at = momentOf(date, k.time) - k.remind! * MINUTE
    return at > from && at <= to ? [{ kind: 'task', at, name: k.name, date, time: k.time, ...(k.by ? { by: k.by } : {}) }] : []
  })).sort((a, b) => a.at - b.at)
}

/** next 是預測的下一次；lead 是提前幾天，0 是不提醒。 */
export function duePeriod(next: Run | undefined, lead: number, from: number, to: number): Reminder[] {
  if (!next || !lead) return []
  const at = momentOf(toKey(next.start - lead))
  return at > from && at <= to ? [{ kind: 'period', at, date: toKey(next.start) }] : []
}
