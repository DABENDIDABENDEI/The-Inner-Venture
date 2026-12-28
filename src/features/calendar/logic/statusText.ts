// 經期狀態寫成一行：日曆的按鈕、桌面組件、週期面板共用。
import { i18n } from '@/core/i18n'
import type { CycleStatus, Run } from './cycle'
import { shortDate, toKey } from './dates'

export const rangeText = ({ start, end }: Run): string => (start === end ? shortDate(toKey(start)) : `${shortDate(toKey(start))}–${shortDate(toKey(end))}`)

/** wide：放得下時寫出起訖，否則只寫開始那天。 */
export function statusText(s: CycleStatus, wide = false): string {
  const { t } = i18n.global
  if (s.kind === 'on') return t('calendar.cycle.on', { n: s.day })
  if (s.kind === 'late') return t('calendar.cycle.late', { n: s.days })
  if (s.kind === 'next') return t('calendar.cycle.next', { date: wide ? rangeText(s) : shortDate(toKey(s.start)) })
  return t(`calendar.cycle.${s.kind}`)
}
