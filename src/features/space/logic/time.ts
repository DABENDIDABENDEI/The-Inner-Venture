import { formatMonthDayWeekday, formatTime, i18n } from '@/core/i18n'

const MIN = 60_000

/** 範例資料直接寫好文字；真的發的照時間算，一小時內說「幾分鐘前」。 */
export function timeText({ at, time = '' }: { at?: number; time?: string }, now = Date.now()): string {
  if (!at) return time
  const ago = now - at
  if (ago < MIN) return i18n.global.t('space.justNow')
  if (ago < 60 * MIN) return i18n.global.t('space.minutesAgo', { n: Math.floor(ago / MIN) })
  const d = new Date(at)
  return d.toDateString() === new Date(now).toDateString() ? formatTime(d) : `${formatMonthDayWeekday(d)} ${formatTime(d)}`
}
