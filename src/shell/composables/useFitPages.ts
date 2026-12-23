// 主畫面每一頁都要一屏放下、不垂直捲動。放不下時依序收緊頂部時鐘：
// tight＝藏起英文小字、時鐘變小；tighter＝再藏起日期。高的手機維持原本的大時鐘。放得下還有剩時，把空位分到各列之間。
//
// 這裡改間距會改變格子高度，又會觸發 ResizeObserver 再算一次。為了不要一直互相觸發（iPhone 上圖示每一幀上下跳）：
// 1. 重算時不先拿掉已經加的間距，而是從量到的數字扣掉它；結果一樣就什麼都不寫。
// 2. 尺寸和上次算完時一樣，就是自己改出來的，不再算。
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

const LEVELS = ['tight', 'tighter'] as const

/** 空位夠時列距補到這麼多；再多就太散了，剩下的留在頁面底部。 */
const ROOMY_GAP = 28

const overflows = (page: HTMLElement) => page.scrollHeight > page.clientHeight + 1

/** 這一頁每個列距可以多加多少。applied 是現在已經加上去的，要從量到的數字扣掉。 */
function roomFor(page: HTMLElement, grid: HTMLElement, applied: number): number {
  if (!grid.querySelector('[data-part=app-icon]')) return 0
  const rows = getComputedStyle(grid)
  const gaps = rows.gridTemplateRows.split(' ').length - 1
  if (gaps <= 0) return 0
  const box = page.getBoundingClientRect()
  const scale = page.offsetHeight ? box.height / page.offsetHeight : 1
  const below = (box.bottom - grid.getBoundingClientRect().bottom) / scale - parseFloat(getComputedStyle(page).paddingBottom)
  const spare = below + applied * gaps
  const gap = (parseFloat(rows.rowGap) || 0) - applied
  return Math.max(0, Math.floor(Math.min(ROOMY_GAP - gap, spare / gaps)))
}

/** 頁面底部還有空位時，把它分到組件和圖示之間，不要上面擠成一團、下面空一大塊。只有組件的頁維持原本的間距。 */
function spreadRows(page: HTMLElement): void {
  const grid = page.querySelector<HTMLElement>(':scope > .grid')
  if (!grid) return
  const applied = parseFloat(grid.style.getPropertyValue('--row-extra')) || 0
  const extra = roomFor(page, grid, applied)
  if (extra === applied) return
  if (extra) grid.style.setProperty('--row-extra', `${extra}px`)
  else grid.style.removeProperty('--row-extra')
}

export function fitPage(page: HTMLElement): void {
  if (page.dataset.fit) delete page.dataset.fit
  spreadRows(page)
  if (!overflows(page)) return
  for (const level of LEVELS) {
    page.dataset.fit = level
    if (!overflows(page)) break
  }
  spreadRows(page)
}

export function useFitPages(root: Ref<HTMLElement | null>, deps: () => unknown) {
  let ro: ResizeObserver | undefined
  let settled = ''
  const grids = () => [...(root.value?.querySelectorAll<HTMLElement>('.page > .grid') ?? [])]
  const shape = () => [root.value?.clientWidth, root.value?.clientHeight, ...grids().map((g) => g.offsetHeight)].join()
  function fit(): void {
    for (const page of root.value?.querySelectorAll<HTMLElement>('.page') ?? []) fitPage(page)
    settled = shape()
  }
  function observe(): void {
    ro?.disconnect()
    if (!root.value || typeof ResizeObserver === 'undefined') return
    ro = new ResizeObserver(() => { if (shape() !== settled) fit() })
    ro.observe(root.value)
    // 組件是非同步載入的，載入後高度才確定。
    for (const grid of grids()) ro.observe(grid)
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
