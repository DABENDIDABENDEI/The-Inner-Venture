import { ref, onMounted, onBeforeUnmount } from 'vue'

/** 每 10 秒更新一次的現在時間，給主畫面時鐘用。 */
export function useNow(intervalMs = 10_000) {
  const now = ref(new Date())
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => { timer = setInterval(() => { now.value = new Date() }, intervalMs) })
  onBeforeUnmount(() => clearInterval(timer))
  return now
}
