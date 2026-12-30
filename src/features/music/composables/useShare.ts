// 分享歌或歌單：手機用系統的分享選單，沒有就複製連結。
import { platform } from '@/core/platform'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'

export function useShare() {
  const { t } = useI18n()
  async function copy(text: string, done: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text)
      showToast(t(done))
    } catch { showToast(t('common.error'), 'error') }
  }
  async function share(title: string, url: string | undefined): Promise<void> {
    if (!platform.supports.share) return copy([title, url].filter(Boolean).join(' '), 'music.collection.copied')
    // 使用者自己取消也會丟出錯誤，不用管。
    await navigator.share({ title, ...(url ? { url } : { text: title }) }).catch(() => undefined)
  }
  return { copy, share }
}
