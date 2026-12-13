import { ref, onMounted, type Ref } from 'vue'

/** 橫向分頁：用 scroll-snap 捲動，記錄目前在第幾頁；一開始停在 startIndex。 */
export function usePager(el: Ref<HTMLElement | null>, startIndex: number) {
  const active = ref(startIndex)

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

  onMounted(() => goTo(startIndex, false))
  return { active, onScroll, goTo }
}
