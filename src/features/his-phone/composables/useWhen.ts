// 手機裡的時間：今天只寫幾點，昨天寫「昨天」，更早的寫日期。
import { useI18n } from '@/core/i18n'
import { listTime } from '@/core/talk'

export function useWhen(): (at?: number) => string {
  const { t } = useI18n()
  return (at) => (at ? listTime(at, { today: t('his-phone.today'), yesterday: t('his-phone.yesterday') }) : '')
}
