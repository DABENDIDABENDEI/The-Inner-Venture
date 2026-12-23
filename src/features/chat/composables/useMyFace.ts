// 你在這段對話裡是誰，以及當場換一個。只影響這段對話，之後和他開的新對話會沿用。
import { ref, shallowRef, watch, type Ref } from 'vue'
import { loadRepo } from '@/core/feature'
import { meFor, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import type { ChatContact } from '../types'

export function useMyFace(contact: Ref<ChatContact | undefined>) {
  const { t } = useI18n()
  const me = shallowRef<Me>()
  const choosing = ref(false)
  watch(contact, async (c) => {
    if (c) me.value = await meFor(c).catch(() => undefined)
  }, { immediate: true })
  async function become(next: Me): Promise<void> {
    if (!contact.value) return
    try {
      await (await loadRepo<ChatRepo>('chat')).switchMe(contact.value.id, next.id)
      me.value = next
      showToast(t('chat.me.switched', { name: next.name }))
    } catch { showToast(t('common.error'), 'error') }
  }
  return { me, choosing, become }
}
