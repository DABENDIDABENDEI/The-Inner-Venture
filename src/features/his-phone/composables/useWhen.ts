// 手機裡的時間：今天只寫幾點，昨天寫「昨天」，更早的寫日期。
import { useI18n } from '@/core/i18n'
import { dayLabel, listTime } from '@/core/talk'

const useWords = () => {
  const { t } = useI18n()
  return () => ({ today: t('his-phone.today'), yesterday: t('his-phone.yesterday') })
}
export function useWhen(): (at?: number) => string {
  const words = useWords()
  return (at) => (at ? listTime(at, words()) : '')
}
/** 只要日子：今天、昨天、幾月幾日。 */
export function useDay(): (at: number) => string {
  const words = useWords()
  return (at) => dayLabel(at, words())
}
