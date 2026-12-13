import { ref, shallowRef, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import type { SmsRepo } from '../data/repo'
import type { SmsMessage, SmsThread } from '../types'

/** 單一對話：打開時自動標為已讀；送出只加在畫面上（之後接 AI）。 */
export function useThread() {
  const route = useRoute()
  const id = String(route.query.id ?? '')
  const thread = shallowRef<SmsThread>()
  const messages = ref<SmsMessage[]>([])
  const draft = ref('')
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const repo = await loadRepo<SmsRepo>('sms')
      const res = await repo.getMessages(id)
      thread.value = res.thread
      messages.value = res.messages
      await repo.markRead(id)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  function send(): void {
    const text = draft.value.trim()
    if (!text) return
    messages.value.push({ id: `local-${Date.now()}`, from: 'me', text, at: new Date().toISOString() })
    draft.value = ''
  }

  onMounted(load)
  return { thread, messages, draft, loading, error, reload: load, send }
}
