// 點兩下＝喜歡，點一下＝打開。等一小段時間才知道是哪一種。
import { onUnmounted, ref } from 'vue'

const GAP = 260
export function useTaps(onDouble: () => void, onSingle: (i: number) => void = () => {}) {
  /** 每次點兩下加一，畫面用它重播愛心。 */
  const burst = ref(0)
  let timer = 0
  onUnmounted(() => clearTimeout(timer))
  function tap(i = 0): void {
    if (timer) {
      clearTimeout(timer)
      timer = 0
      burst.value++
      onDouble()
      return
    }
    timer = window.setTimeout(() => { timer = 0; onSingle(i) }, GAP)
  }
  return { burst, tap }
}
