// 點一則訊息後可以做的事。
import { computed, ref, shallowRef, type Ref } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n, labeled } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import { lastTurn } from '@/core/talk'
import { showToast } from '@/ui'
import type { MessageAction } from '../components/MessageSheet.vue'
import type { ChatRepo } from '../data/repo'
import { keepSticker } from '../data/stickers'
import { whoIs } from '../logic/group'
import { MINE } from '../logic/stars'
import type { ChatContact, ChatMessage } from '../types'

interface Room {
  id: Ref<string>; contact: Ref<ChatContact | undefined>; messages: Ref<ChatMessage[]>
  act: (run: (r: ChatRepo) => Promise<unknown>) => Promise<boolean>; again: (redo?: boolean) => Promise<void>
}

export function useMessageMenu({ id, contact, messages, act, again }: Room, { dial, quote }: { dial: () => void; quote: (m: ChatMessage) => void }) {
  const { t } = useI18n()
  const open = ref(false)
  const message = shallowRef<ChatMessage>()
  const isLast = computed(() => messages.value.at(-1)?.id === message.value?.id)
  const isLastTurn = computed(() => lastTurn(messages.value).some((m) => m.id === message.value?.id))
  function show(m: ChatMessage): void {
    message.value = m
    open.value = true
  }
  const after = (m: ChatMessage): string[] => messages.value.slice(messages.value.findIndex((x) => x.id === m.id) + 1).map((x) => x.id)

  async function toNote(m: ChatMessage): Promise<void> {
    const name = contact.value?.name ?? ''
    const note = { title: t('chat.message.noteTitle', { name }), body: m.from === 'them' ? labeled(name, m.text) : m.text, mood: 'starry' }
    try {
      await (await loadRepo<{ save(n: typeof note): Promise<unknown> }>('notes')).save(note)
      showToast(t('chat.message.noted'))
    } catch { showToast(t('common.error'), 'error') }
  }
  const run: Record<MessageAction, (m: ChatMessage) => Promise<unknown>> = {
    quote: async (m) => quote(m),
    star: async (m) => { if (await act((r) => r.star(id.value, m.id, MINE, true))) showToast(t('chat.star.done')) },
    unstar: (m) => act((r) => r.star(id.value, m.id, MINE, false)),
    keep: async ({ sticker, imageId }) => {
      try { showToast(t(await keepSticker({ name: sticker?.name ?? '', url: sticker?.url, imageId }) ? 'chat.sticker.kept' : 'chat.sticker.had')) } catch { showToast(t('common.error'), 'error') }
    },
    copy: async (m) => {
      try { await navigator.clipboard.writeText(m.text); showToast(t('chat.message.copied')) } catch { showToast(t('common.error'), 'error') }
    },
    again: () => again(true),
    rewind: async (m) => { if (await act((r) => r.removeMessages(id.value, after(m)))) await again() },
    note: toNote,
    call: async () => dial(),
    remove: (m) => act((r) => r.removeMessages(id.value, [m.id])),
    removeAfter: (m) => act((r) => r.removeMessages(id.value, after(m))),
  }
  function onAct(action: MessageAction): void {
    open.value = false
    if (message.value) void run[action](message.value)
  }
  async function onEdit(text: string): Promise<void> {
    const m = message.value
    if (m && text && await act((r) => r.editMessage(id.value, m.id, text))) open.value = false
  }
  /** 這句是誰說的；群聊才看 who。 */
  const nameOf = (who?: string): string => callMember(whoIs(contact.value, who)) || (contact.value?.name ?? '')
  return { nameOf, open, message, isLast, isLastTurn, show, onAct, onEdit }
}
