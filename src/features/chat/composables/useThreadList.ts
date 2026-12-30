// 對話列表的資料：搜尋、最後一句、時間、未讀，還有「現在的我」。
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { on } from '@/core/events'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe, listMe, setMe, type Me } from '@/core/identity'
import { callMember, fillNames } from '@/core/prompt'
import { listTime } from '@/core/talk'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { barOf } from '../data/statusBar'
import { isBlocked } from '../logic/block'
import { whoIs } from '../logic/group'
import { live } from '../logic/engine'
import { typingLine } from '../logic/statusBar'
import type { ChatThread } from '../types'
import { useEventText } from './useEventText'

/** 現在的我，和用別的身分聊的那幾段要標出來的那個你。 */
function useFaces() {
  const { t } = useI18n()
  const people = shallowRef<Me[]>([])
  const current = ref('')
  const ready = ref(false)
  const me = computed(() => people.value.find((p) => p.id === current.value))
  const faceOf = ({ contact }: ChatThread): Me | undefined => people.value.find((p) => p.id === contact.personaId)
  const mask = (thread: ChatThread): Me | undefined => { const face = faceOf(thread); return face?.id === current.value ? undefined : face }
  onMounted(async () => {
    const { items, activeId } = await listMe().catch(() => ({ items: [], activeId: '' }))
    people.value = items
    current.value = activeId ?? ''
    ready.value = true
  })
  async function become(next: Me): Promise<void> {
    try {
      await setMe(next.id)
      current.value = next.id
      showToast(t('chat.me.switched', { name: next.name }))
    } catch { showToast(t('common.error'), 'error') }
  }
  return { ready, me, faceOf, mask, become }
}

export function useThreadList() {
  const { t } = useI18n()
  const eventText = useEventText()
  const { data, loading, error, reload } = useRepoQuery('chat', (r: ChatRepo) => r.listThreads())
  const { ready, me, faceOf, mask, become } = useFaces()
  const q = ref('')
  const words = computed(() => ({ today: t('chat.today'), yesterday: t('chat.yesterday') }))
  const list = computed(() => {
    const word = q.value.trim().toLowerCase()
    return (data.value ?? []).filter((x) => !word || `${x.contact.name}\n${x.last?.text ?? ''}`.toLowerCase().includes(word))
  })
  function preview(thread: ChatThread): string {
    const { contact, last } = thread
    const now = live[contact.id]
    if (now && contact.members) return t('chat.typingNow')
    if (now) return fillNames(typingLine(barOf(contact), now.roll, t('chat.typingNow')), { char: contact.name, user: callMe(faceOf(thread) ?? me.value) })
    if (last?.event) return eventText(contact, last.event)
    const who = contact.members && whoIs(contact, last?.who)
    const kind = last?.call ? t('chat.call.tag') : last?.voice ? t('chat.voice.tag') : last?.image ? t('chat.image') : ''
    if (who && last) return `${callMember(who)}：${kind}${last.text}`
    return [isBlocked(contact) ? t('chat.block.tag') : '', kind, last?.text].filter(Boolean).join(' ') || t('chat.noMessages')
  }
  const when = ({ last }: ChatThread): string => (last ? listTime(last.at, words.value) : '')
  // 他在別的畫面回覆時，列表也跟著更新。
  onUnmounted(on('chat:changed', async () => {
    try { data.value = await (await loadRepo<ChatRepo>('chat')).listThreads() } catch { /* 下次打開會再讀 */ }
  }))
  return { list, q, loading, error, reload, preview, when, ready, me, mask, become }
}
