import { ref, onBeforeUnmount } from 'vue'

/** 每秒倒數；可暫停、繼續、重來。之後背景運行時改用結束時間戳計算。 */
export function useCountdown(initial: number) {
  const total = ref(initial)
  const left = ref(initial)
  const running = ref(false)
  let timer: ReturnType<typeof setInterval> | undefined

  function tick(): void {
    left.value = Math.max(0, left.value - 1)
    if (left.value === 0) pause()
  }
  function start(): void {
    if (running.value) return
    running.value = true
    timer = setInterval(tick, 1000)
  }
  function pause(): void {
    running.value = false
    clearInterval(timer)
  }
  function reset(seconds = total.value): void {
    pause()
    total.value = seconds
    left.value = seconds
  }
  const toggle = (): void => (running.value ? pause() : start())

  onBeforeUnmount(pause)
  return { total, left, running, start, pause, reset, toggle }
}
