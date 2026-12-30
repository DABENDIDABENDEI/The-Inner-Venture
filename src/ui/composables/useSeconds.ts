import { onUnmounted, ref, watch } from 'vue'

/** 從某個時間到現在過了幾秒，每秒更新。 */
export function useSeconds(since: () => number | undefined) {
  const seconds = ref(0)
  const tick = (): void => { const at = since(); seconds.value = at ? Math.floor((Date.now() - at) / 1000) : 0 }
  watch(since, tick, { immediate: true })
  const timer = setInterval(tick, 500)
  onUnmounted(() => clearInterval(timer))
  return seconds
}
