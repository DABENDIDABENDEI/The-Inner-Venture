// 主畫面每一頁都要一屏放下、不垂直捲動。放不下時依序收緊頂部時鐘：
// tight＝藏起英文小字、時鐘變小；tighter＝再藏起日期。高的手機維持原本的大時鐘。放得下還有剩時，把空位分到各列之間。
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

const LEVELS = ['tight', 'tighter'] as const

/** 空位夠時列距補到這麼多；再多就太散了，剩下的留在頁面底部。 */
const ROOMY_GAP = 28

/** 頁面底部還有空位時，把它分到組件和圖示之間，不要上面擠成一團、下面空一大塊。只有組件的頁維持原本的間距。 */
function spreadRows(page: HTMLElement): void {
  const grid = page.querySelector<HTMLElement>(':scope > .grid')
  if (!grid?.querySelector('[data-part=app-icon]')) return
  const box = page.getBoundingClientRect()
  const scale = page.offsetHeight ? box.height / page.offsetHeight : 1
  const css = getComputedStyle(page)
  const spare = (box.bottom - grid.getBoundingClientRect().bottom) / scale - parseFloat(css.paddingBottom)
  const rows = getComputedStyle(grid)
  const gaps = rows.gridTemplateRows.split(' ').length - 1
  const extra = Math.floor(Math.min(ROOMY_GAP - (parseFloat(rows.rowGap) || 0), spare / gaps))
  if (gaps > 0 && extra > 0) grid.style.setProperty('--row-extra', `${extra}px`)
}

export function fitPage(page: HTMLElement): void {
  page.querySelector<HTMLElement>(':scope > .grid')?.style.removeProperty('--row-extra')
  shrinkClock(page)
  spreadRows(page)
}

function shrinkClock(page: HTMLElement): void {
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
