// 主畫面一頁怎麼排進一屏：純計算，不碰畫面。放不下時依序收緊大時鐘，再縮小列距；放得下還有剩時把空位分到各列之間。

/** 時鐘的三種樣子：原本、tight（藏起英文小字、時鐘變小）、tighter（再藏起日期）。 */
export const CLOCK_LEVELS = ['', 'tight', 'tighter'] as const
export type ClockLevel = (typeof CLOCK_LEVELS)[number]

/** 空位夠時列距補到這麼多；再多就太散了，剩下的留在頁面底部。 */
const ROOMY_GAP = 28
/** 放不下時列距最少縮到這麼多，再放不下才擠到下一頁。 */
const SNUG_GAP = 5

export interface PageSizes {
  /** 頁面扣掉上下內距後的高度。 */
  room: number
  /** 時鐘每一種樣子的高度，順序同 CLOCK_LEVELS；小時鐘只有一種。 */
  headers: number[]
  /** 時鐘和格子之間的距離。 */
  headGap: number
  /** 每一列的高度。半排組件佔兩列時，每列算組件的一半，兩列中間不另外算列距。 */
  rows: number[]
  /** 列距有幾個；沒給就是列數減一。 */
  gaps?: number
  /** 樣式表裡的列距，不含分進去的空位。 */
  gap: number
  /** 這一頁要不要把空位分到各列之間。 */
  spread: boolean
}
export interface PagePlan { level: ClockLevel; extra: number; fits: boolean }

export function planPage(s: PageSizes): PagePlan {
  const gaps = Math.max(0, s.gaps ?? s.rows.length - 1)
  const grid = s.headGap + s.rows.reduce((sum, h) => sum + h, 0) + gaps * s.gap
  const spare = (header: number) => s.room - header - grid
  const found = s.headers.findIndex((h) => spare(h) >= -1)
  const at = found < 0 ? s.headers.length - 1 : found
  if (found < 0 && gaps) {
    const less = Math.floor(spare(s.headers[at]) / gaps)
    if (s.gap + less >= SNUG_GAP) return { level: CLOCK_LEVELS[at], extra: less, fits: true }
  }
  const extra = s.spread && gaps ? Math.max(0, Math.floor(Math.min(ROOMY_GAP - s.gap, spare(s.headers[at]) / gaps))) : 0
  return { level: CLOCK_LEVELS[at], extra, fits: found >= 0 }
}
