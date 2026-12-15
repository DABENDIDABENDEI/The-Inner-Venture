// 「剛剛」「5 分鐘前」「3 天前」，超過 30 天就顯示日期。
import { formatDateTime, useI18n } from '@/core/i18n'

export function useRelativeTime() {
  const { t } = useI18n()
  return (ts: number, now = Date.now()): string => {
    const min = Math.floor((now - ts) / 60_000)
    if (min < 1) return t('shell.time.justNow')
    if (min < 60) return t('shell.time.minutes', { n: min })
    if (min < 60 * 24) return t('shell.time.hours', { n: Math.floor(min / 60) })
    if (min < 60 * 24 * 30) return t('shell.time.days', { n: Math.floor(min / 60 / 24) })
    return formatDateTime(new Date(ts)).slice(0, 10)
  }
}
