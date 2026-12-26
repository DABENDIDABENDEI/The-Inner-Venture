// AI 整理記憶：結果先放在 draft 給使用者看，按下「換成這份」才寫進「他記得的事」。
import { onUnmounted, ref } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { summarize } from '../logic/memory'

/** flush：先存好還沒存的字；write：寫入記憶，回傳有沒有存成功。 */
export function useMemoryDraft(id: string, flush: () => Promise<void>, write: (memory: string) => Promise<boolean>) {
  const { t } = useI18n()
  const thinking = ref(false)
  const reviewing = ref(false)
  const draft = ref('')
  let gone = false
  onUnmounted(() => { gone = true })

  async function remember(): Promise<void> {
    if (thinking.value) return
    thinking.value = true
    try {
      await flush()
      const thread = await (await loadRepo<ChatRepo>('chat')).getThread(id)
      const text = thread && await summarize(thread)
      if (gone) return
      // 空的結果不能拿來取代，當作失敗。
      if (!text) throw new Error('Empty summary')
      draft.value = text
      reviewing.value = true
    } catch (err) {
      console.warn('[chat] summarize failed', err)
      if (!gone) showToast(t('chat.memory.failed'), 'error')
    } finally { thinking.value = false }
  }
  async function accept(): Promise<void> {
    // 還在等著存的舊字先存完，才不會晚一步蓋掉這份。
    await flush()
    if (!await write(draft.value)) return
    reviewing.value = false
    showToast(t('chat.memory.done'))
  }
  return { thinking, reviewing, draft, remember, accept }
}
