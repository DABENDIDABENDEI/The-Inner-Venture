// 番茄鐘頁的狀態：場次、倒數、白噪音、聊天面板、交換頭像、換人陪。
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useKept } from '@/ui'
import type { PomoSession } from '../types'
import { timer, type Mode } from '../logic/timer'
import { useCompany } from './useCompany'

/** 桌面組件帶著 ?mode= 進來就開始那一種；已經在走同一種就接著走。從下一頁返回時不重新開始。 */
function useBegin(): (session: PomoSession) => void {
  const { query } = useRoute()
  const begun = useKept('begun', false)
  return ({ focusSeconds, breakSeconds }) => {
    timer.sync()
    const asked: Mode | undefined = begun.value ? undefined : query.mode === 'rest' ? 'rest' : query.mode === 'focus' ? 'focus' : undefined
    begun.value = true
    if (timer.left.value && (!asked || asked === timer.mode.value)) {
      if (asked) timer.start()
      return
    }
    const next = asked ?? 'focus'
    timer.begin(next, next === 'rest' ? breakSeconds : focusSeconds)
  }
}

export function usePomodoro() {
  const loading = ref(true)
  const error = ref<unknown>(null)
  const noiseOn = ref(true)
  const chatOpen = ref(false)
  const swapped = ref(false)
  const choosing = ref(false)
  const begin = useBegin()
  const { seen, ...company } = useCompany(() => Math.ceil(timer.left.value / 60))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      begin(await company.meet())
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

  let tick: ReturnType<typeof setInterval> | undefined
  onMounted(() => { tick = setInterval(timer.sync, 250); void load() })
  onBeforeUnmount(() => clearInterval(tick))
  return { ...company, loading, error, reload: load, noiseOn, chatOpen, openChat, choosing, swapped, timer }
}
