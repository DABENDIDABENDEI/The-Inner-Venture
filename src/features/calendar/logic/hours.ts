// 計劃的時段：幾點到幾點。結束比開始早就是隔天。
import type { Task } from '../types'

type Hours = Pick<Task, 'time' | 'end'>
const DAY = 24 * 60
const toMinutes = (s: string): number => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
const toTime = (n: number): string => {
  const m = ((n % DAY) + DAY) % DAY
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** 19:30–21:00；沒有結束時間就只有開始。 */
export const hoursOf = ({ time, end }: Hours): string => (time ? [time, end].filter(Boolean).join('–') : '')
export const nextDay = ({ time, end }: Hours): boolean => !!time && !!end && end < time
/** 多長，單位是分鐘；沒有結束時間就是 0。 */
export const lengthOf = ({ time, end }: Hours): number => (time && end ? (toMinutes(end) - toMinutes(time) + DAY) % DAY : 0)
/** 換了開始時間，一樣長。 */
export const shifted = (old: Hours, time?: string): string | undefined => (time && old.time && old.end ? toTime(toMinutes(time) + lengthOf(old)) : time ? old.end : undefined)
/** 畫面上短短的寫法：3h、1h30m、45m。 */
export function shortLength(minutes: number): string {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60]
  return `${h ? `${h}h` : ''}${m ? `${m}m` : ''}`
}
