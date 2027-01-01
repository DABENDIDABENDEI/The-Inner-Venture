// 主畫面每一頁都要一屏放下、不垂直捲動（怎麼排見 layout/fitPlan）。
//
// 規則：這裡只量「不會被排版結果影響」的尺寸，量完只寫一次。絕對不要改了樣式再量、量完又改回去，
// 也不要監看會被結果改變的元素；那樣會自己觸發自己，iPhone 上整個桌面會每一幀跳來跳去。
// 會隨結果改變的有：頁面上看得到的大時鐘、格子的高度和 row-gap。所以：
// - 大時鐘三種樣子的高度從 .probe 裡看不見的三份量；
// - 半排組件的高度從 .probe 的 .square 量，只有半排組件經過的列不讀（它的高度會跟著列距變）；
// - 列距讀頁面上的 row-gap（和格子用同一個 --gap，但不含 --row-extra）；
// - 只監看外框、.probe、小時鐘和每個圖示、組件自己。
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { planPage, type PagePlan, type PageSizes } from '../layout/fitPlan'

const px = (v: string) => parseFloat(v) || 0
const gridOf = (page: HTMLElement) => page.querySelector<HTMLElement>(':scope > .grid')
function headersOf(page: HTMLElement): HTMLElement[] {
  const probes = page.querySelectorAll<HTMLElement>(':scope > .probe > header')
  return [...(probes.length ? probes : page.querySelectorAll<HTMLElement>(':scope > header'))]
}

/** 各列的高度和列距的數目。track 是 HomeGrid 標的列種類（見 layout/cells 的 tracksOf）。 */
function rowsIn(page: HTMLElement, grid: HTMLElement, css: CSSStyleDeclaration): Pick<PageSizes, 'rows' | 'gaps'> {
  if (!grid.childElementCount) return { rows: [] }
  const px4 = css.gridTemplateRows.split(' ').map(px)
  const track = grid.dataset.tracks && css.getPropertyValue('--cells').trim() ? grid.dataset.tracks : ''
  const halves = [...track].filter((k) => k === 'h').length
  if (!halves) return { rows: px4.filter((h) => h > 0) }
  const square = page.querySelector<HTMLElement>(':scope > .probe > .square')?.offsetHeight ?? 0
  return { rows: px4.map((h, i) => (track[i] === 'h' ? square / 2 : h)), gaps: px4.length - 1 - halves / 2 }
}

/** 只讀不寫：這一頁的尺寸。不是手機主畫面的頁回傳 null。 */
export function readSizes(page: HTMLElement): PageSizes | null {
  const grid = gridOf(page)
  if (!grid || !page.clientHeight) return null
  const pageCss = getComputedStyle(page)
  const gridCss = getComputedStyle(grid)
  return {
    room: page.clientHeight - px(pageCss.paddingTop) - px(pageCss.paddingBottom),
    headers: headersOf(page).map((h) => h.offsetHeight),
    headGap: px(gridCss.marginTop),
    ...rowsIn(page, grid, gridCss),
    gap: px(pageCss.rowGap),
    // 只有組件的頁維持原本的間距；橫放的手機有跨列的組件，列高會跟著列距變，也不分。
    spread: pageCss.getPropertyValue('--spread').trim() !== '0' && !!grid.querySelector('[data-part=app-icon]'),
  }
}

/** 只讀不寫：這一頁現在應該怎麼排。 */
export function readPlan(page: HTMLElement): PagePlan | null {
  const sizes = readSizes(page)
  return sizes && planPage(sizes)
}

export function fitPage(page: HTMLElement): void {
  const plan = readPlan(page)
  if (!plan) return
  if ((page.dataset.fit ?? '') !== plan.level) {
    if (plan.level) page.dataset.fit = plan.level
    else delete page.dataset.fit
  }
  const grid = gridOf(page)!
  const extra = plan.extra ? `${plan.extra}px` : ''
  if (grid.style.getPropertyValue('--row-extra') === extra) return
  if (extra) grid.style.setProperty('--row-extra', extra)
  else grid.style.removeProperty('--row-extra')
}

export function useFitPages(root: Ref<HTMLElement | null>, deps: () => unknown) {
  let ro: ResizeObserver | undefined
  let frame = 0
  const pages = () => [...(root.value?.querySelectorAll<HTMLElement>('.page') ?? [])]
  const fit = () => pages().forEach(fitPage)
  function observe(): void {
    ro?.disconnect()
    if (!root.value || typeof ResizeObserver === 'undefined') return
    ro = new ResizeObserver(fit)
    ro.observe(root.value)
    for (const page of pages()) for (const el of [...headersOf(page), ...page.querySelectorAll(':scope > .probe > .square'), ...(gridOf(page)?.children ?? [])]) ro.observe(el)
  }
  function start(): void {
    observe()
    fit()
    // iPhone 有時晚一幀才套用 container query 的樣式，下一幀再核對一次；一樣就什麼都不寫。
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(fit) })
  }
  onMounted(start)
  watch(deps, () => nextTick(start), { deep: true })
  onBeforeUnmount(() => { ro?.disconnect(); cancelAnimationFrame(frame) })
}
