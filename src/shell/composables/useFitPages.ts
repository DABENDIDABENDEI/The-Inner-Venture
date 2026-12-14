// 主畫面每一頁都要一屏放下、不垂直捲動。放不下時依序收緊頂部時鐘：
// tight＝藏起英文小字、時鐘變小；tighter＝再藏起日期。高的手機維持原本的大時鐘。
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

const LEVELS = ['tight', 'tighter'] as const

export function fitPage(page: HTMLElement): void {
  delete page.dataset.fit
  for (const level of LEVELS) {
    if (page.scrollHeight <= page.clientHeight + 1) return
    page.dataset.fit = level
  }
}

export function useFitPages(root: Ref<HTMLElement | null>, deps: () => unknown) {
  let ro: ResizeObserver | undefined
  function fit(): void {
    for (const page of root.value?.querySelectorAll<HTMLElement>('.page') ?? []) fitPage(page)
  }
  function observe(): void {
    ro?.disconnect()
    if (!root.value || typeof ResizeObserver === 'undefined') return
    ro = new ResizeObserver(fit)
    ro.observe(root.value)
    // 組件是非同步載入的，載入後高度才確定。
    for (const grid of root.value.querySelectorAll('.page > .grid')) ro.observe(grid)
  }
  onMounted(() => {
    observe()
    fit()
  })
  watch(deps, () => nextTick(() => {
    observe()
    fit()
  }), { deep: true })
  onBeforeUnmount(() => ro?.disconnect())
}
