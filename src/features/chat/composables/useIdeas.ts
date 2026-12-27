// 聊天室裡的回覆建議：現在有哪幾句、打開時沒有就去想、挑一句放進輸入框。
import { computed, ref, watch, type Ref } from 'vue'
import { profileFor, isReady } from '@/core/ai'
import { currentIdeas, ideaApi, ideaFailed, makeIdeas, thinking } from '../logic/ideas'
import type { ChatContact, ChatMessage } from '../types'

interface Room { id: Ref<string>; contact: Ref<ChatContact | undefined>; messages: Ref<ChatMessage[]>; writing: Ref<unknown> }

export function useIdeas({ id, contact, messages, writing }: Room, drawer: Ref<string>, draft: Ref<string>) {
  const list = computed(() => (writing.value ? [] : currentIdeas(contact.value, messages.value)))
  const state = computed(() => {
    if (writing.value) return 'waiting'
    if (!isReady(profileFor(ideaApi()))) return 'setup'
    if (thinking[id.value]) return 'thinking'
    if (ideaFailed[id.value]) return 'failed'
    return list.value.length ? 'ready' : 'empty'
  })
  const refresh = (): void => { if (messages.value.length) void makeIdeas(id.value) }
  watch(drawer, (now) => { if (now === 'ideas' && state.value === 'empty') refresh() })
  /** 剛放進去的那句還沒改過就換掉，自己打的字留著接在後面。 */
  const filled = ref('')
  function fill(text: string): void {
    draft.value = !draft.value.trim() || draft.value === filled.value ? text : draft.value + text
    filled.value = draft.value
  }
  return { list, state, refresh, fill }
}
