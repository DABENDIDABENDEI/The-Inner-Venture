// 現在的時間，幾秒更新一次；切回來時馬上更新。
import { onBeforeUnmount, ref } from 'vue'

export function useNow(every = 5000) {
  const now = ref(new Date())
  const look = (): void => { if (!document.hidden) now.value = new Date() }
  const timer = setInterval(look, every)
  document.addEventListener('visibilitychange', look)
  onBeforeUnmount(() => { clearInterval(timer); document.removeEventListener('visibilitychange', look) })
  return now
}
