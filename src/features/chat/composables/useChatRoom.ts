// 聊天室：載入對話、送出、等他回覆（顯示「正在輸入」）、捲到最下面。
import { nextTick, onMounted, ref, shallowRef, type Ref } from 'vue'
import { loadRepo } from '@/core/feature'
import type { ChatRepo } from '../data/repo'
import type { ChatContact, ChatMessage } from '../types'

export function useChatRoom(id: string, scroller: Ref<HTMLElement | null>) {
  const contact = shallowRef<ChatContact>()
  const messages = ref<ChatMessage[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)
  const typing = ref(false)
  const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

  async function toBottom(): Promise<void> {
    await nextTick()
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
  }
  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const r = await repo()
      const data = await r.getThread(id)
      contact.value = data?.contact
      messages.value = data?.messages ?? []
      await r.markRead(id)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
      await toBottom()
    }
  }
  async function send(text: string): Promise<void> {
    const body = text.trim()
    if (!body) return
    const r = await repo()
    messages.value.push(await r.send(id, body))
    await toBottom()
    typing.value = true
    try {
      messages.value.push(await r.awaitReply(id))
    } finally {
      typing.value = false
      await toBottom()
    }
  }
  onMounted(load)
  return { contact, messages, loading, error, typing, reload: load, send }
}
