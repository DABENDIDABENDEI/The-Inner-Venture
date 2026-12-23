// 編輯模式下某一頁放不下（組件拉大、拖進來、新增）時，把超出去的那一個擠到下一頁最前面；
// 最後一頁也放不下就自動加一頁。手指還按著（拖動、拉尺寸）時先不擠，放開以後才整理，東西才不會在手指底下亂跑。
// 量的時候用一般狀態的版面（不算編輯模式頂部多出來的空間），免得一進編輯就把東西擠走。
import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'
import { flipPages, pushToNextPage } from '../layout/layoutStore'
import { fitPage } from './useFitPages'

const MAX_STEPS = 40

/** 位置最低的那一個就是超出去的；一樣低就挑排在後面的。小圖示會補進大組件旁邊的空位，所以不一定是排在最後的。 */
function lowest(items: HTMLElement[]): HTMLElement {
  const bottom = (el: HTMLElement) => el.getBoundingClientRect().bottom
  return items.reduce((low, el) => (bottom(el) >= bottom(low) - 2 ? el : low))
}

/** 找出第一個放不下的頁，把超出去的東西擠到下一頁。有擠就回傳 true。 */
export function spillOnce(home: HTMLElement): boolean {
  home.dataset.measuring = 'true'
  try {
    const pages = [...home.querySelectorAll<HTMLElement>('.pager > .page')]
    for (const [i, page] of pages.entries()) {
      fitPage(page)
      if (page.scrollHeight <= page.clientHeight + 1) continue
      const shown = [...page.querySelectorAll<HTMLElement>('[data-home-key]')]
      // 只剩一個還放不下（例如很矮的螢幕上的大日曆）：擠過去也一樣，就不動了。
      if (shown.length <= 1) continue
      const last = lowest(shown).dataset.homeKey
      if (!last || i >= flipPages().length) continue
      pushToNextPage(last, i)
      return true
    }
    return false
  } finally {
    delete home.dataset.measuring
    for (const page of home.querySelectorAll<HTMLElement>('.pager > .page')) fitPage(page)
  }
}

export function usePageSpill(home: Ref<HTMLElement | null>, editing: Ref<boolean>, busy: () => boolean) {
  let running = false
  async function spill(): Promise<void> {
    if (running || !home.value) return
    running = true
    try {
      for (let step = 0; step < MAX_STEPS && home.value && spillOnce(home.value); step++) await nextTick()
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
