// 跳棋：六角星棋盤 121 個洞，兩個人各 10 顆，先手在下面，先全部走到對面的贏。
import { sideOf, type Cells, type Move, type Rules, type Side, type Spot } from './types'

const ROWS = [1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1]
const TALL = Math.sqrt(3) / 2
const spots: Spot[] = ROWS.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: (13 - n) / 2 + i + 0.5, y: row * TALL + 0.5 })))
const COUNT = spots.length
const near = (x: number, y: number): number => spots.findIndex((s) => Math.abs(s.x - x) < 0.1 && Math.abs(s.y - y) < 0.1)
/** 每個洞六個方向的下一個洞，沒有就是 -1。 */
export const NEXT = spots.map(({ x, y }) => [[1, 0], [0.5, TALL], [-0.5, TALL], [-1, 0], [-0.5, -TALL], [0.5, -TALL]].map(([dx, dy]) => near(x + dx, y + dy)))
/** 兩個人出發的三角形；要去的是對方的。 */
export const HOME = { 1: Array.from({ length: 10 }, (_, i) => COUNT - 1 - i), [-1]: Array.from({ length: 10 }, (_, i) => i) } as Record<Side, number[]>
/** 走到另一個洞最少幾步。 */
const STEPS = spots.map((a) => spots.map((b) => {
  const rows = Math.round(Math.abs(a.y - b.y) / TALL)
  return rows + Math.max(0, Math.round(Math.abs(a.x - b.x) - rows / 2))
}))

function setup(): Cells {
  const cells = Array<number>(COUNT).fill(0)
  for (const side of [1, -1] as const) for (const i of HOME[side]) cells[i] = side
  return cells
}
/** 走一格，或隔著一顆棋一直跳。 */
function movesFrom(cells: Cells, from: number): Move[] {
  const out: Move[] = NEXT[from].filter((to) => to >= 0 && !cells[to]).map((to) => ({ from, to }))
  const paths = new Map<number, number[]>([[from, []]])
  const queue = [from]
  for (const here of queue) for (let d = 0; d < 6; d++) {
    const over = NEXT[here][d]
    const to = over >= 0 && over !== from && cells[over] ? NEXT[over][d] : -1
    if (to < 0 || cells[to] || paths.has(to)) continue
    const path = here === from ? [] : [...paths.get(here)!, here]
    paths.set(to, path)
    queue.push(to)
    out.push({ from, to, ...(path.length ? { path } : {}) })
  }
  return out
}
const moves = (cells: Cells, side: Side): Move[] => cells.flatMap((v, i) => (v === side ? movesFrom(cells, i) : []))
/** 對面填滿了就贏。對方留在裡面不走的，兩顆以內不算。 */
const HOLDOUTS = 2
function won(cells: Cells, side: Side): 'home' | undefined {
  const goal = HOME[-side as Side]
  let left = 0
  for (const i of goal) {
    if (!cells[i]) return
    if (cells[i] !== side) left++
  }
  return left <= HOLDOUTS ? 'home' : undefined
}
/** 還差多遠。落後的扣比較多，才不會有人一直留在後面。 */
function remaining(cells: Cells, side: Side): number {
  const open = HOME[-side as Side].filter((i) => cells[i] !== side)
  let total = 0
  for (let i = 0; i < COUNT; i++) {
    if (cells[i] !== side || HOME[-side as Side].includes(i)) continue
    let far = 99
    for (const goal of open) far = Math.min(far, STEPS[i][goal])
    total += 10 + far * 10 + far * far + Math.abs(spots[i].x - 6.5)
  }
  return total
}
const score = (cells: Cells, side: Side): number => remaining(cells, -side as Side) - remaining(cells, side)
function options(cells: Cells, side: Side): Move[] {
  const gain = ({ from, to }: Move): number => (spots[from!].y - spots[to].y) * sideOf(side)
  return moves(cells, side).map((m) => ({ m, r: gain(m) })).filter(({ r }, _, all) => r > -1 || all.length < 12).sort((a, b) => b.r - a.r).slice(0, 18).map(({ m }) => m)
}

export const checkers: Rules = {
  layout: { w: 13, h: 16 * TALL + 1, spots },
  setup, moves, won,
  stuck: 'draw',
  engine: { options, score, trades: false, depth: 1, slack: { easy: 45, normal: 8 } },
}
