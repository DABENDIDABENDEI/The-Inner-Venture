// 番茄鐘頁的狀態：場次、倒數、白噪音、聊天面板、交換頭像。
import { computed, ref, shallowRef, onMounted } from 'vue'
import { loadRepo } from '@/core/feature'
import type { PomodoroRepo } from '../data/repo'
import type { PomoChatLine, PomoSession } from '../types'
import { useCountdown } from './useCountdown'

export function usePomodoro() {
  const session = shallowRef<PomoSession>()
  const chat = ref<PomoChatLine[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)
  const noiseOn = ref(true)
  const chatOpen = ref(false)
  const seen = ref(false)
  const swapped = ref(false)
  const timer = useCountdown(25 * 60)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const repo = await loadRepo<PomodoroRepo>('pomodoro')
      const [s, c] = await Promise.all([repo.getSession(), repo.listChat()])
      session.value = s
      chat.value = c
      timer.reset(s.focusSeconds)
      timer.left.value = s.focusSeconds - 2
      timer.start()
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  async function send(text: string): Promise<void> {
    if (!text.trim()) return
    chat.value.push(await (await loadRepo<PomodoroRepo>('pomodoro')).sendChat(text.trim()))
  }

  const theirLines = computed(() => chat.value.filter((c) => c.from === 'them').slice(-3))
  const unread = computed(() => (seen.value ? 0 : theirLines.value.length))
  function openChat(): void {
    chatOpen.value = true
    seen.value = true
  }

  onMounted(load)
  return { session, chat, loading, error, reload: load, noiseOn, chatOpen, openChat, swapped, timer, send, theirLines, unread }
}
