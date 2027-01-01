// 手機桌面的自由擺放：把 cells.ts 算出來的位置寫回排版。只有手機直放的頁用；寬畫面和橫放照順序排。
// 一頁沒人動過時照順序排；拖過任何一項，整頁就固定下來（每一項記下 at），之後不會自己重排。
import type { WidgetSize } from '@/core/feature'
import { desk } from '../customize/store'
import { resolveItems, type ResolvedItem } from '../composables/useHomeItems'
import { arrange, closeBlank, put, rowsOf, seat, spanOf, type Board, type Cell } from './cells'
import type { HomeItem, HomePage } from './homeLayout'
import { addItem, itemKey, layout, pushToNextPage, setItemSize } from './layoutStore'

const sizeOf = (item: ResolvedItem) => (item.kind === 'widget' ? item.size : undefined)
export const boardOf = (items: ResolvedItem[]): Board => arrange(items.map((i) => ({ key: i.key, at: i.at, ...spanOf(sizeOf(i), desk.cols) })), desk.cols)
const boardOn = (page: HomePage): Board => boardOf(resolveItems(page.items))
/** 這一頁有沒有人自己擺過。 */
export const isPlaced = (page: HomePage): boolean => page.items.some((it) => it.at)
const pageOf = (key: string): HomePage | undefined => layout.pages.find((p) => p.items.some((it) => itemKey(it) === key))

function write(page: HomePage, board: Board): void {
  for (const item of page.items) {
    const s = board.get(itemKey(item))
    if (s) item.at = { c: s.c, r: s.r }
  }
}

/** 拖到某一頁的某一格。放不下去（壓在大組件上）時不動，回傳 false。 */
export function placeItem(key: string, page: HomePage, to: Cell): boolean {
  const from = pageOf(key)
  const item = from?.items.find((it) => itemKey(it) === key)
  const [shown] = item ? resolveItems([item]) : []
  if (!from || !item || !shown) return false
  const next = put(boardOn(page), key, spanOf(sizeOf(shown), desk.cols), to, desk.cols)
  if (!next) return false
  if (from !== page) {
    write(from, boardOn(from))
    from.items.splice(from.items.indexOf(item), 1)
    page.items.push(item)
  }
  write(page, next)
  return true
}

/** 圖示拖到放滿組件的頁：放在第一個空格，沒有就接在最後。 */
export function placeLast(key: string, page: HomePage): boolean {
  const icon = spanOf(undefined, desk.cols)
  return placeItem(key, page, seat(boardOn(page), key, icon, desk.cols).get(key)!)
}

/** 記下現在的排版；呼叫回傳的函式就放回去。拖動時每換一格都從原本的樣子重算，經過的東西才不會被弄亂。 */
export function keepPages(): () => void {
  const saved = layout.pages.map((p) => ({ id: p.id, items: p.items.map((it): HomeItem => ({ ...it })) }))
  return () => {
    for (const page of layout.pages) page.items = (saved.find((s) => s.id === page.id)?.items ?? []).map((it) => ({ ...it }))
  }
}

/** 改組件的尺寸；自己擺過的頁會讓旁邊的東西讓開。 */
export function resizeItem(key: string, size: WidgetSize): void {
  const page = pageOf(key)
  const before = page && isPlaced(page) ? boardOn(page) : undefined
  setItemSize(key, size)
  const spot = before?.get(key)
  if (!page || !before || !spot) return
  const next = put(before, key, spanOf(size, desk.cols), spot, desk.cols)
  if (next) write(page, next)
}

function settle(page: HomePage, key: string): void {
  if (!isPlaced(page)) return
  const shown = resolveItems(page.items)
  const me = shown.find((i) => i.key === key)
  if (me) write(page, seat(boardOf(shown.filter((i) => i !== me)), key, spanOf(sizeOf(me), desk.cols), desk.cols))
}

/** 新增到這一頁。 */
export function addToPage(item: HomeItem, pageId: string): void {
  const key = addItem(item, pageId)
  const page = pageOf(key)
  if (page) settle(page, key)
}

/** 這一頁放不下：先收掉空白列；沒有空白列才把 key 擠到下一頁。 */
export function makeRoom(pageIndex: number, key: string): void {
  const page = layout.pages[pageIndex]
  const tighter = isPlaced(page) ? closeBlank(boardOn(page)) : undefined
  if (tighter) return write(page, tighter)
  const item = page.items.find((it) => itemKey(it) === key)
  if (item) delete item.at
  pushToNextPage(key, pageIndex)
  settle(layout.pages[pageIndex + 1], key)
}

/** 自動排列：照現在看到的順序排滿，不留空格。 */
export function tidyPage(page: HomePage): void {
  const board = boardOn(page)
  const rank = (it: HomeItem): number => { const s = board.get(itemKey(it)); return s ? s.r * 100 + s.c : rowsOf(board) * 100 }
  page.items = [...page.items].sort((a, b) => rank(a) - rank(b)).map((it) => { const { at: _at, ...rest } = it; return rest })
}
