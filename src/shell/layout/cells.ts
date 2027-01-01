// 手機桌面每一頁的格子：哪一項在第幾欄第幾列。純計算，不碰畫面和存檔。
// 圖示佔一格；半排的組件（2x2）佔兩欄兩列，旁邊可以疊兩排圖示；整排的組件不管多高都自己佔一列。
import type { WidgetSize } from '@/core/feature'

export interface Cell { c: number; r: number }
export interface Span { w: number; h: number }
export interface Box extends Span { key: string; at?: Cell }
export type Spot = Cell & Span
export type Board = Map<string, Spot>

export function spanOf(size: WidgetSize | undefined, cols: number): Span {
  if (!size) return { w: 1, h: 1 }
  return size === '2x2' ? { w: 2, h: 2 } : { w: cols, h: 1 }
}

const hits = (a: Spot, b: Spot): boolean => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h
const inside = (a: Spot, b: Spot): boolean => a.c >= b.c && a.r >= b.r && a.c + a.w <= b.c + b.w && a.r + a.h <= b.r + b.h
const isFree = (board: Board, s: Spot, cols: number): boolean => s.c >= 0 && s.r >= 0 && s.c + s.w <= cols && ![...board.values()].some((o) => hits(o, s))
export const rowsOf = (board: Board): number => Math.max(0, ...[...board.values()].map((s) => s.r + s.h))

function firstFree(board: Board, { w, h }: Span, cols: number, from = 0): Spot {
  for (let i = from; ; i++) {
    const s = { c: i % cols, r: Math.floor(i / cols), w, h }
    if (isFree(board, s, cols)) return s
  }
}

/** 排出一頁。沒有人自己擺過位置的頁照順序排滿；擺過的照存的位置，放不下或新加的補進第一個空位。 */
export function arrange(boxes: Box[], cols: number): Board {
  const board: Board = new Map()
  for (const { key, at, w, h } of boxes) if (at && isFree(board, { ...at, w, h }, cols)) board.set(key, { ...at, w, h })
  const placed = board.size > 0
  let from = 0
  for (const box of boxes) {
    if (board.has(box.key)) continue
    const s = firstFree(board, box, cols, from)
    board.set(box.key, s)
    if (!placed) from = s.r * cols + s.c
  }
  return board
}

const isBlank = (board: Board, r: number): boolean => ![...board.values()].some((s) => s.r <= r && r < s.r + s.h)
/** 從第 r 列開始的都往下（往上）移 by 列。 */
const shift = (board: Board, r: number, by: number): Board => new Map([...board].map(([k, s]) => [k, s.r >= r ? { ...s, r: s.r + by } : s]))
/** 從 r 開始往上（往下）找一條不會切到任何組件的列界線。 */
function seam(board: Board, r: number, dir: 1 | -1): number {
  const cut = [...board.values()].find((s) => s.r < r && r < s.r + s.h)
  return cut ? seam(board, dir < 0 ? cut.r : cut.r + cut.h, dir) : r
}

/** 插在中間：空出來的列收起來，插入的地方以下往下移。往下拖時插在碰到的後面，往上拖時插在前面。 */
function wedge(rest: Board, hit: Spot[], s: Spot, key: string, old?: Spot): Board {
  let board = rest
  const down = !!old && old.r < s.r
  let at = down ? Math.max(...hit.map((o) => o.r + o.h)) : Math.min(s.r, ...hit.map((o) => o.r))
  for (let r = old ? old.r + old.h - 1 : -1; old && r >= old.r; r--) {
    if (!isBlank(board, r) || r >= rowsOf(board)) continue
    board = shift(board, r + 1, -1)
    if (at > r) at--
  }
  at = seam(board, at, down ? 1 : -1)
  return shift(board, at, s.h).set(key, { ...s, r: at })
}

/** 被佔到位置的各自搬到最近的空位：先看同一列，再看別列，最後才多開一列。 */
function scatter(rest: Board, hit: [string, Spot][], s: Spot, key: string, cols: number): Board {
  const rows = rowsOf(rest)
  const board: Board = new Map(rest)
  for (const [k] of hit) board.delete(k)
  board.set(key, s)
  for (const [k, o] of hit) {
    let best: { s: Spot; far: number } | undefined
    for (let i = 0; i < (rowsOf(board) + o.h) * cols; i++) {
      const to = { ...o, c: i % cols, r: Math.floor(i / cols) }
      const far = Math.abs(to.c - o.c) + Math.abs(to.r - o.r) * 2 + (to.r + to.h > rows ? 9 : 0)
      if ((!best || far < best.far) && isFree(board, to, cols)) best = { s: to, far }
    }
    board.set(k, best?.s ?? { ...o, c: 0, r: rowsOf(board) })
  }
  return board
}

/**
 * 把 key 放到 to。空的就直接放，其他東西都不動；有東西時一樣大的互換，整排的插在中間，其他的讓到最近的空位。
 * 小的壓在大的上面時不放（回傳 undefined），不然拖圖示經過組件，組件會一直跑掉。
 */
export function put(board: Board, key: string, span: Span, to: Cell, cols: number): Board | undefined {
  const old = board.get(key)
  const rest: Board = new Map(board)
  rest.delete(key)
  let s: Spot = { c: Math.min(Math.max(0, to.c), cols - span.w), r: Math.max(0, to.r), ...span }
  let hit = [...rest].filter(([, o]) => hits(o, s))
  if (!hit.length) return rest.set(key, s)
  if (hit.some(([, o]) => o.w * o.h > s.w * s.h)) return undefined
  const twin = hit.length === 1 && hit[0][1].w === s.w && hit[0][1].h === s.h ? hit[0][1] : undefined
  if (twin) s = { ...twin }
  hit = [...rest].filter(([, o]) => hits(o, s))
  const same = old && old.w === s.w && old.h === s.h
  if (same && !hits(old, s) && hit.every(([, o]) => inside(o, s))) {
    for (const [k, o] of hit) rest.set(k, { ...o, c: o.c - s.c + old.c, r: o.r - s.r + old.r })
    return rest.set(key, s)
  }
  if (s.w === cols || hit.some(([, o]) => o.w === cols)) return wedge(rest, hit.map(([, o]) => o), s, key, old)
  return scatter(rest, hit, s, key, cols)
}

/** 新來的（新增、從上一頁擠過來）：有空位就補進去；沒有的話，圖示接在最後，組件放最上面、其他往下移。 */
export function seat(board: Board, key: string, span: Span, cols: number): Board {
  const s = firstFree(board, span, cols)
  if (s.r + s.h <= rowsOf(board) || span.h * span.w === 1) return new Map(board).set(key, s)
  return shift(board, 0, span.h).set(key, { c: 0, r: 0, ...span })
}

/** 放不下時先收掉最下面的一列空白；沒有空白列時回傳 undefined。 */
export function closeBlank(board: Board): Board | undefined {
  for (let r = rowsOf(board) - 1; r >= 0; r--) if (isBlank(board, r)) return shift(board, r + 1, -1)
  return undefined
}

/**
 * 每一列的高度怎麼決定：a 看內容；e 是空白列，和圖示一樣高；h 是只有半排組件經過的列，高度是組件的一半。
 * 有 h 的列時，組件旁邊沒有圖示，整頁就不會因為分成兩列而變高。
 */
export function tracksOf(board: Board): ('a' | 'e' | 'h')[] {
  return Array.from({ length: rowsOf(board) }, (_, r) => {
    const on = [...board.values()].filter((s) => s.r <= r && r < s.r + s.h)
    if (!on.length) return 'e'
    return on.every((s) => s.h === 2) ? 'h' : 'a'
  })
}
