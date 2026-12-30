// 找到藏起來的東西：記下來、他之後可能會知道、第一次找到時顯示一下。
import { useI18n } from '@/core/i18n'
import { phoneRepo } from '../logic/refresh'
import { secretCount } from '../logic/secrets'
import { saw } from '../logic/session'
import { showNote } from './useNote'

export function useFind(owner: string, reread: () => Promise<void>) {
  const { t } = useI18n()
  /** text：直接顯示的一句話；沒有就說找到了幾個。 */
  return async (secret: string, what: string, text?: string): Promise<void> => {
    saw(owner, what)
    const repo = await phoneRepo()
    if (!await repo.found(owner, secret)) return
    const { found, all } = secretCount(await repo.contents(owner))
    showNote(t(`his-phone.found.${secret.split(':')[0]}`), text ?? t('his-phone.found.count', { n: found, all }))
    await reread()
  }
}
