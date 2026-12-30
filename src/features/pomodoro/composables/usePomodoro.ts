// 番茄鐘頁的狀態：場次、倒數、聊天面板、交換頭像、換人陪。
import { ref, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { on } from '@/core/events'
import { useKept } from '@/ui'
import type { PomoOptions } from '../types'
import { options } from '../logic/options'
import { timer, type Mode } from '../logic/timer'
import { useCompany } from './useCompany'

const secondsOf = (mode: Mode, { focus, rest } = options.value): number => (mode === 'rest' ? rest : focus) * 60

/** 桌面組件帶著 ?mode= 進來就開始那一種；已經在走同一種就接著走。從下一頁返回時不重新開始。 */
function useBegin(): () => void {
  const { query } = useRoute()
  const begun = useKept('begun', false)
  return () => {
    timer.sync()
    const asked: Mode | undefined = begun.value ? undefined : query.mode === 'rest' ? 'rest' : query.mode === 'focus' ? 'focus' : undefined
    begun.value = true
    if (!asked) {
      if (!timer.left.value) timer.ready('focus', secondsOf('focus'))
    } else if (timer.left.value && asked === timer.mode.value) timer.start()
    else timer.begin(asked, secondsOf(asked))
  }
}
/** 改了時長：還沒開始的這一段馬上照新的，已經開始的等下一段。 */
function saveOptions(next: PomoOptions): void {
  options.value = next
  if (!timer.begun.value) timer.reset(secondsOf(timer.mode.value))
}

export function usePomodoro() {
  const loading = ref(true)
  const error = ref<unknown>(null)
  const chatOpen = ref(false)
  const swapped = ref(false)
  const choosing = ref(false)
  const begin = useBegin()
  const { seen, ...company } = useCompany(() => Math.ceil(timer.left.value / 60))

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      await company.meet()
      begin()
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
  const off = on('pomodoro:finished', () => { void company.recount() })
  watch(chatOpen, (open) => { if (open) seen.value = true })
  onBeforeUnmount(() => { clearInterval(tick); off() })
  return { ...company, loading, error, reload: load, chatOpen, openChat, choosing, swapped, timer, options, saveOptions }
}
