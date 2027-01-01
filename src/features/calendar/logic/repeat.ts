// 重複的計劃：只存一份，哪一天有由這裡算。哪幾天做完、哪幾天不要，記在那一份上面。
import type { Task } from '../types'
import { toNum } from './dates'

export const REPEATS = ['day', 'weekday', 'week', 'month', 'year'] as const
export type Repeat = (typeof REPEATS)[number]

/** 2000-01-02 是星期日。 */
const SUNDAY = toNum('2000-01-02')
const weekdayOf = (n: number): number => (((n - SUNDAY) % 7) + 7) % 7
/** 那個月沒有這一天時（31 號、2 月 29 號），用那個月的最後一天。 */
const fit = (year: number, month: number, day: number): number => Math.min(day, new Date(year, month, 0).getDate())

export function occursOn(task: Pick<Task, 'date' | 'repeat' | 'skip'>, date: string): boolean {
  if (!task.repeat) return task.date === date
  if (date < task.date || task.skip?.includes(date)) return false
  const [from, n] = [toNum(task.date), toNum(date)]
  const [, startMonth, startDay] = task.date.split('-').map(Number)
  const [year, month, day] = date.split('-').map(Number)
  switch (task.repeat) {
    case 'day': return true
    case 'weekday': return weekdayOf(n) % 6 !== 0
    case 'week': return (n - from) % 7 === 0
    case 'month': return day === fit(year, month, startDay)
    case 'year': return month === startMonth && day === fit(year, month, startDay)
  }
}

/** 那一天看到的樣子：日期換成那天，做完沒有也看那天。 */
export const onDay = (task: Task, date: string): Task =>
  (task.repeat ? { ...task, date, since: task.date, done: !!task.doneOn?.includes(date), focus: task.focusOn?.[date] } : task)
