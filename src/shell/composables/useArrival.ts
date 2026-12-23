// 剛打開網頁時組件還沒載完，圖示會先擠在上面再跳下去；等組件載好、排好再一次淡入。網路很慢時最多等一下就先顯示。
import { nextTick, onMounted, ref } from 'vue'

const LONGEST_WAIT = 1200
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

/** loads：桌面上每個組件的載入函式。回傳的 ref 在可以顯示時變成 true。 */
export function useArrival(loads: () => (() => Promise<unknown>)[]) {
  const arrived = ref(false)
  onMounted(async () => {
    const limit = window.setTimeout(() => { arrived.value = true }, LONGEST_WAIT)
    await Promise.allSettled(loads().map((load) => load()))
    await nextTick()
    // 一幀讓組件出現，一幀讓 useFitPages 排好。
    await frame()
    await frame()
    clearTimeout(limit)
    arrived.value = true
  })
  return arrived
}
