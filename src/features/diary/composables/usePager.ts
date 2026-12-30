// 一頁一頁翻：現在翻到第幾張（0 是封面），翻到某一張。返回這個畫面時還在原本那一頁。
import { nextTick, ref, type Ref } from 'vue'
import { useKept } from '@/ui'

export function usePager(box: Ref<HTMLElement | undefined>) {
  const at = useKept('page', -1)
  const ready = ref(false)
  /** 正要翻去哪一張：連點兩下要翻兩頁，不能等捲完才算。 */
  let heading = -1
  let still: ReturnType<typeof setTimeout> | undefined
  const width = (): number => box.value?.clientWidth || 1
  function onScroll(): void {
    if (!ready.value) return
    at.value = Math.round(box.value!.scrollLeft / width())
    clearTimeout(still)
    still = setTimeout(() => { heading = -1 }, 120)
  }
  function go(n: number, smooth = true): void {
    const last = (box.value?.childElementCount ?? 1) - 1
    const to = Math.min(last, Math.max(0, n))
    heading = to
    box.value?.scrollTo({ left: to * width(), behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' })
  }
  const step = (by: number): void => go((heading >= 0 ? heading : at.value) + by)
  /** 第一次打開：翻到 first；從別的畫面返回就回到原本那頁。 */
  async function open(first: number): Promise<void> {
    if (ready.value) return
    await nextTick()
    go(at.value >= 0 ? at.value : first, false)
    at.value = at.value >= 0 ? at.value : first
    ready.value = true
  }
  /** 視窗大小變了，還停在同一頁。 */
  const keep = (): void => go(at.value, false)
  return { at, go, step, open, onScroll, keep }
}
