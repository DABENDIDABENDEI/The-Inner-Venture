// 番茄鐘頁的狀態：場次、倒數、白噪音、聊天面板、交換頭像、換人陪。
import { ref, onMounted } from 'vue'
import { useCompany } from './useCompany'
import { useCountdown } from './useCountdown'

export function usePomodoro() {
  const loading = ref(true)
  const error = ref<unknown>(null)
  const noiseOn = ref(true)
  const chatOpen = ref(false)
  const swapped = ref(false)
  const choosing = ref(false)
  const timer = useCountdown(25 * 60)
  const { seen, ...company } = useCompany(() => Math.ceil(timer.left.value / 60))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const s = await company.meet()
      timer.reset(s.focusSeconds)
      timer.left.value = s.focusSeconds - 2
      timer.start()
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }
  function openChat(): void {
    chatOpen.value = true
    seen.value = true
  }

  onMounted(load)
  return { ...company, loading, error, reload: load, noiseOn, chatOpen, openChat, choosing, swapped, timer }
}
