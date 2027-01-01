// 聊天記錄：查找、分類、跳回那一句、匯出成文字檔。
import { computed, shallowRef, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { formatDateTime, useI18n, joined } from '@/core/i18n'
import { callMe, meFor, type Me } from '@/core/identity'
import { platform } from '@/core/platform'
import { callMember } from '@/core/prompt'
import { listTime } from '@/core/talk'
import { showToast, useKept } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { whoIs } from '../logic/group'
import { lookUp, TABS, toText, type HistoryTab } from '../logic/history'
import type { ChatContact, ChatMessage } from '../types'
import type { Face } from '../components/ChatFace.vue'
import { useEventText } from './useEventText'

/** 一次列幾則。 */
const PAGE = 40
const safeName = (s: string): string => s.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 40)

/** 每則是誰說的、頭像、誰收藏了。 */
function useNames(contact: Ref<ChatContact | undefined>) {
  const { t } = useI18n()
  const me = shallowRef<Me>()
  watch(contact, async (c) => { if (c) me.value = await meFor(c).catch(() => undefined) }, { immediate: true })
  const him = (who?: string): string => callMember(whoIs(contact.value, who)) || (contact.value?.name ?? '')
  const mine = (): string => callMe(me.value)
  return {
    nameOf: (m: ChatMessage): string => (m.from === 'me' ? mine() : him(m.who)),
    callerOf: (l: { me?: boolean; who?: string }): string => (l.me ? mine() : him(l.who)),
    faceOf: (m: ChatMessage): Face | undefined => (m.from === 'me' ? me.value : whoIs(contact.value, m.who) ?? contact.value),
    starredBy: (m: ChatMessage): string => joined((m.stars ?? []).map((s) => (s.by === 'me' ? t('chat.events.me') : him(s.by)))),
  }
}

export function useHistory() {
  const { t } = useI18n()
  const router = useRouter()
  const id = String(useRoute().query.id ?? '')
  const { data, loading, error, reload } = useRepoQuery('chat', (r: ChatRepo) => r.getThread(id))
  const eventText = useEventText()
  const tab = useKept<HistoryTab>('tab', 'all')
  const q = useKept('q', '')
  const size = useKept('size', PAGE)
  watch([tab, q], () => { size.value = PAGE })
  const contact = computed(() => data.value?.contact)
  const messages = computed(() => data.value?.messages ?? [])
  const names = useNames(contact)
  const found = computed(() => lookUp(messages.value, tab.value, q.value.trim()))
  const words = computed(() => ({ today: t('chat.today'), yesterday: t('chat.yesterday') }))

  /** 匯出全部，或只有收藏的。 */
  function save(kind: 'all' | 'star'): void {
    const c = contact.value
    if (!c) return
    const list = kind === 'all' ? messages.value : lookUp(messages.value, 'star').reverse()
    const title = t(c.members ? 'chat.history.headGroup' : 'chat.history.head', { name: c.name })
    const text = toText([title, t('chat.history.when', { time: formatDateTime(new Date()) })], list, { ...names, eventOf: (m) => (m.event ? eventText(c, m.event) : '') })
    // 開頭加上記號，Windows 的記事本才認得是 UTF-8。
    platform.saveFile(`${safeName(title)}.txt`, new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }))
    showToast(t('chat.history.exported', { n: lookUp(list, 'all').length }))
  }
  return {
    ...names, contact, loading, error, reload, tab, q, found, save,
    tabs: computed(() => TABS.map((x) => ({ id: x, label: t(`chat.history.tabs.${x}`) }))),
    shown: computed(() => found.value.slice(0, size.value)),
    more: () => { size.value += PAGE },
    counts: computed(() => ({ all: lookUp(messages.value, 'all').length, star: lookUp(messages.value, 'star').length })),
    when: (m: ChatMessage) => listTime(m.at, words.value),
    jump: (m: ChatMessage) => router.push(featureRoute('chat', 'room', { id, at: m.id })),
    back: computed(() => `/app/chat/${contact.value?.members ? 'group' : 'settings'}?id=${encodeURIComponent(id)}`),
  }
}
