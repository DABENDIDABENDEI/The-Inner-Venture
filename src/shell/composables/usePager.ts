import { ref, onMounted, watch, type Ref } from 'vue'

/** 上次停在主畫面的第幾頁。從 App 返回時回到這一頁，而不是固定回主頁。 */
const lastPage = new Map<string, number>()

/** 橫向分頁：用 scroll-snap 捲動，記錄目前在第幾頁；一開始停在上次離開的那頁（沒有就停在 startIndex）。 */
export function usePager(el: Ref<HTMLElement | null>, startIndex: number, memoryKey?: string) {
  const first = (memoryKey ? lastPage.get(memoryKey) : undefined) ?? startIndex
  const active = ref(first)
  if (memoryKey) watch(active, (i) => lastPage.set(memoryKey, i))

  function onScroll(): void {
    const node = el.value
    if (!node || !node.clientWidth) return
    active.value = Math.round(node.scrollLeft / node.clientWidth)
  }

  function goTo(index: number, smooth = true): void {
    const node = el.value
    if (!node) return
    node.scrollTo({ left: index * node.clientWidth, behavior: smooth && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 'smooth' : 'instant' })
  }

  onMounted(() => goTo(first, false))
  return { active, onScroll, goTo }
}
