// 編輯模式下某一頁放不下（組件拉大、拖進來、新增）時，把超出去的那一個擠到下一頁最前面；
// 最後一頁也放不下就自動加一頁。手指還按著（拖動、拉尺寸）時先不擠，放開以後才整理，東西才不會在手指底下亂跑。
// 編輯模式和平常的版面一樣高，所以直接讀就好，不用為了量而改樣式（原因見 useFitPages）。
import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'
import { makeRoom } from '../layout/cellStore'
import { flipPages, pushToNextPage, surface } from '../layout/layoutStore'
import { readPlan } from './useFitPages'

const MAX_STEPS = 40

/** 位置最低的那一個就是超出去的；一樣低就挑排在後面的。小圖示會補進大組件旁邊的空位，所以不一定是排在最後的。 */
function lowest(items: HTMLElement[]): HTMLElement {
  const bottom = (el: HTMLElement) => el.getBoundingClientRect().bottom
  return items.reduce((low, el) => (bottom(el) >= bottom(low) - 2 ? el : low))
}

/** 手機的頁看算出來的結果；寬畫面的頁會自己往下捲，看內容有沒有超出去。 */
function tooTall(page: HTMLElement): boolean {
  const plan = readPlan(page)
  return plan ? !plan.fits : page.scrollHeight > page.clientHeight + 1
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

/** 找出第一個放不下的頁，把超出去的東西擠到下一頁。有擠就回傳 true。 */
export function spillOnce(home: HTMLElement): boolean {
  const pages = [...home.querySelectorAll<HTMLElement>('.pager > .page')]
  for (const [i, page] of pages.entries()) {
    if (!tooTall(page)) continue
    const shown = [...page.querySelectorAll<HTMLElement>('[data-home-key]')]
    // 只剩一個還放不下（例如很矮的螢幕上的大日曆）：擠過去也一樣，就不動了。
    if (shown.length <= 1) continue
    const last = lowest(shown).dataset.homeKey
    if (!last || i >= flipPages().length) continue
    if (surface.value === 'phone') makeRoom(i, last)
    else pushToNextPage(last, i)
    return true
  }
  return false
}

export function usePageSpill(home: Ref<HTMLElement | null>, editing: Ref<boolean>, busy: () => boolean) {
  let running = false
  async function spill(): Promise<void> {
    if (running || !home.value) return
    running = true
    try {
      // 搬走就存進排版了，所以手機上等版面穩定下來再判斷，不要被還沒套用完的樣式騙到。寬畫面的列高是固定的，不用等。
      if (surface.value === 'phone') {
        await nextFrame()
        await nextFrame()
      }
      for (let step = 0; step < MAX_STEPS && home.value && editing.value && !busy() && spillOnce(home.value); step++) await nextTick()
    } finally {
      running = false
    }
  }
  const shape = () => JSON.stringify(flipPages().map((p) => p.items))
  // 組件是非同步載入的：剛放上來時還是矮矮的載入中，載完才變高。內容尺寸一變就再量一次。
  let frame = 0
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => { if (editing.value && !busy()) void spill() })
  })
  function observe(): void {
    ro?.disconnect()
    if (editing.value && home.value) for (const el of home.value.querySelectorAll('.pager > .page > *')) ro?.observe(el)
  }
  watch([shape, busy, editing], () => {
    if (!editing.value) return observe()
    void nextTick(() => { observe(); if (!busy()) void spill() })
  })
  onBeforeUnmount(() => { ro?.disconnect(); cancelAnimationFrame(frame) })
}
