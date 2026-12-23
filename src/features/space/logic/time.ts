import { formatMonthDayWeekday, formatTime } from '@/core/i18n'

/** 範例資料直接寫好文字；真的發的照時間算。 */
export function timeText({ at, time }: { at?: number; time: string }, now = new Date()): string {
  if (!at) return time
  const d = new Date(at)
  return d.toDateString() === now.toDateString() ? formatTime(d) : `${formatMonthDayWeekday(d)} ${formatTime(d)}`
}
