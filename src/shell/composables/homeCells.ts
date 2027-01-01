// 手機桌面拖動時，手指下是哪一格。每一頁只量一次（還沒動過的樣子），之後都照那次算：
// 換位後列高會變，要是跟著新的列高算，手指停著不動也會在兩格之間跳來跳去。
import { boardOf, keepPages, placeItem, placeLast } from '../layout/cellStore'
import type { Cell } from '../layout/cells'
import { planPage } from '../layout/fitPlan'
import { flipPages, surface } from '../layout/layoutStore'
import type { Ghosted } from './homeGhost'
import { slide } from './homeSlide'
import { readSizes } from './useFitPages'
import { resolveItems } from './useHomeItems'

interface CellMap {
  /** 第一欄左邊離頁面左邊多遠、一欄加間距多寬。 */
  left: number
  step: number
  cols: number
  /** 每一列的下緣；最後面補上這一頁還放得下的空白列。 */
  bottoms: number[]
}

/** 這一頁是不是一格一格擺的（手機直放）。 */
const usesCells = (page: HTMLElement | null | undefined): boolean => {
  const grid = page?.querySelector(':scope > .grid')
  return !!grid && !!getComputedStyle(grid).getPropertyValue('--cells').trim()
}

/** 下面還放得下幾列空白。 */
function spareRows(page: HTMLElement, cell: number): number {
  const sizes = readSizes(page)
  if (!sizes) return 0
  let n = 0
  while (n < 12 && planPage({ ...sizes, rows: [...sizes.rows, ...Array<number>(n + 1).fill(cell)], gaps: (sizes.gaps ?? sizes.rows.length - 1) + n + 1 }).fits) n++
  return n
}

function mapCells(page: HTMLElement): CellMap | null {
  const grid = page.querySelector<HTMLElement>(':scope > .grid')
  if (!grid) return null
  const css = getComputedStyle(grid)
  const box = grid.getBoundingClientRect()
  const z = grid.offsetWidth ? box.width / grid.offsetWidth : 1
  const gapX = (parseFloat(css.columnGap) || 0) * z
  const gapY = (parseFloat(css.rowGap) || 0) * z
  const cols = css.gridTemplateColumns.split(' ').filter(Boolean).length || 4
  const cell = page.querySelector<HTMLElement>(':scope > .probe > .cell')?.offsetHeight ?? 80
  const rows = grid.childElementCount ? css.gridTemplateRows.split(' ').map((v) => (parseFloat(v) || 0) * z) : []
  const all = [...rows, ...Array<number>(spareRows(page, cell)).fill(cell * z)]
  let y = box.top
  const bottoms = all.map((h) => { const b = y + h; y = b + gapY; return b + gapY / 2 })
  return { left: box.left - page.getBoundingClientRect().left, step: (box.width + gapX) / cols, cols, bottoms }
}

/** x、y 是影子左上那一格的中心（螢幕座標）；pageLeft 是頁面停好時的左邊。 */
function cellAt(map: CellMap, x: number, y: number, pageLeft: number): Cell {
  const c = Math.min(map.cols - 1, Math.max(0, Math.floor((x - pageLeft - map.left) / map.step)))
  const r = map.bottoms.findIndex((b) => y < b)
  return { c, r: r < 0 ? Math.max(0, map.bottoms.length - 1) : r }
}

/** 主畫面上第 i 頁的元素。 */
const pageEl = (area: HTMLElement | null, i: number): HTMLElement | null =>
  area?.querySelector<HTMLElement>(`.page[data-page="${CSS.escape(flipPages()[i]?.id ?? '')}"]`) ?? null

interface Target extends Cell { page: string }
export interface CellDrag {
  /** 放回開始拖之前的樣子。 */
  back: () => void
  maps: Map<string, CellMap>
  home: Target | null
  /** 手指現在對著的格子，和最後一次真的放得下的格子。 */
  last: string
  good: Target | null
  /** 影子左上那一格的中心離影子左上角多遠。 */
  dx: number
  dy: number
}
const idOf = (t: Target): string => `${t.page}:${t.c},${t.r}`

function mapOf(g: CellDrag, area: HTMLElement | null, i: number): CellMap | undefined {
  const id = flipPages()[i]?.id
  const el = pageEl(area, i)
  if (id && el && !g.maps.has(id)) { const map = mapCells(el); if (map) g.maps.set(id, map) }
  return id ? g.maps.get(id) : undefined
}

/** 開始拖。不是一格一格擺的畫面回傳 null。 */
export function startCells(d: Ghosted, area: HTMLElement | null, i: number): CellDrag | null {
  const page = flipPages()[i]
  if (surface.value !== 'phone' || !page || !usesCells(pageEl(area, i))) return null
  const spot = boardOf(resolveItems(page.items)).get(d.key)
  const box = pageEl(area, i)?.querySelector(`[data-home-key="${CSS.escape(d.key)}"]`)?.getBoundingClientRect()
  if (!spot || !box) return null
  const home = { page: page.id, c: spot.c, r: spot.r }
  const g: CellDrag = { back: keepPages(), maps: new Map(), home, last: idOf(home), good: null, dx: box.width / spot.w / 2, dy: box.height / spot.h / 2 }
  mapOf(g, area, i)
  return g
}

/** 手指對著另一格時換過去。有換就回傳 true。 */
export function hoverCells(g: CellDrag, d: Ghosted, area: HTMLElement | null, i: number): boolean {
  const box = area?.getBoundingClientRect()
  const map = mapOf(g, area, i)
  const page = flipPages()[i]
  // 手指在 Dock 上時不換。
  if (!box || !map || !page || d.y > box.bottom) return false
  const to: Target = { page: page.id, ...cellAt(map, d.x - d.grabX + g.dx, d.y - d.grabY + g.dy, box.left) }
  if (idOf(to) === g.last) return false
  g.last = idOf(to)
  slide(pageEl(area, i), d.box?.z ?? 1, () => {
    g.back()
    const put = (t: Target | null) => !!t && placeItem(d.key, flipPages().find((p) => p.id === t.page) ?? page, t)
    if (g.home && idOf(to) === idOf(g.home)) g.good = null
    else if (put(to)) g.good = to
    else if (g.good?.page === page.id || g.home?.page === page.id) put(g.good)
    else placeLast(d.key, page)
  })
  return true
}
