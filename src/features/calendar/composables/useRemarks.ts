// 一件計劃下面的留言：誰正在寫、說一句、請角色來、刪掉。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { answerRemark, inviteRemark, writersOf, type Done } from '../logic/cheer'
import type { Remark } from '../types'
import { change } from './useCalendar'

export function useRemarks(plan: () => Done) {
  const { t } = useI18n()
  const draft = ref('')
  const target = ref<Remark>()
  const writers = computed(() => writersOf(plan()))
  /** 角色沒回成時說一聲，你說的那句已經存好了。 */
  async function attempt(run: () => Promise<void>): Promise<void> {
    try { await run() } catch (err) {
      console.warn('[calendar] remark failed', err)
      showToast(t('calendar.remark.failed'), 'error')
    }
  }
  async function send(): Promise<void> {
    const text = draft.value.trim()
    if (!text) return
    const to = target.value
    draft.value = ''
    target.value = undefined
    await attempt(() => answerRemark(plan(), text, to))
  }
  const invite = (characterId: string): Promise<void> => attempt(() => inviteRemark(plan(), characterId))
  const remove = (id: string) => change((r) => r.removeRemark(id))
  const seen = () => change((r) => r.readRemarks(plan().id, plan().date))
  return { draft, target, writers, send, invite, remove, seen }
}
