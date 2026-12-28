// 鬥獸棋：7 × 9，先手在下面。棋子編號就是大小：1 鼠 2 貓 3 狗 4 狼 5 豹 6 虎 7 獅 8 象。
import { grid, sideOf, type Cells, type Move, type Rules, type Side } from './types'

const W = 7
const H = 9
const at = (x: number, y: number): number => y * W + x
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
export const RAT = 1
export const ELEPHANT = 8
const LEAPERS = [6, 7]
export const RIVER = new Set([3, 4, 5].flatMap((y) => [1, 2, 4, 5].map((x) => at(x, y))))
/** 自己家的獸穴和旁邊三個陷阱。 */
export const DEN = { 1: at(3, 8), [-1]: at(3, 0) } as Record<Side, number>
export const TRAPS = { 1: [at(2, 8), at(4, 8), at(3, 7)], [-1]: [at(2, 0), at(4, 0), at(3, 1)] } as Record<Side, number[]>
const START: [number, number, number][] = [[7, 0, 0], [6, 6, 0], [3, 1, 1], [2, 5, 1], [1, 0, 2], [5, 2, 2], [4, 4, 2], [8, 6, 2]]

function setup(): Cells {
  const cells = Array<number>(W * H).fill(0)
  for (const [kind, x, y] of START) {
    cells[at(x, y)] = -kind
    cells[at(W - 1 - x, H - 1 - y)] = kind
  }
  return cells
}
/** 走到有棋的格子時能不能吃。 */
function beats(cells: Cells, from: number, to: number): boolean {
  const kind = Math.abs(cells[from])
  const side = sideOf(cells[from])
  const foe = Math.abs(cells[to])
  if (RIVER.has(from) !== RIVER.has(to)) return false
  if (TRAPS[side].includes(to)) return true
  if (kind === RAT && foe === ELEPHANT) return true
  if (kind === ELEPHANT && foe === RAT) return false
  return kind >= foe
}
/** 往一個方向走會到哪裡；虎和獅遇到河就跳過去，河裡有老鼠擋著不能跳。 */
function land(cells: Cells, x: number, y: number, dx: number, dy: number, kind: number): number | undefined {
  let [cx, cy] = [x + dx, y + dy]
  if (cx < 0 || cy < 0 || cx >= W || cy >= H) return
  if (!RIVER.has(at(cx, cy)) || kind === RAT) return at(cx, cy)
  if (!LEAPERS.includes(kind)) return
  while (RIVER.has(at(cx, cy))) {
    if (cells[at(cx, cy)]) return
    cx += dx
    cy += dy
  }
  return at(cx, cy)
}
function moves(cells: Cells, side: Side): Move[] {
  const out: Move[] = []
  for (let from = 0; from < cells.length; from++) {
    if (cells[from] * side <= 0) continue
    for (const [dx, dy] of STEPS) {
      const to = land(cells, from % W, Math.floor(from / W), dx, dy, Math.abs(cells[from]))
      if (to === undefined || to === DEN[side] || cells[to] * side > 0) continue
      if (!cells[to] || beats(cells, from, to)) out.push({ from, to })
    }
  }
  return out
}
const WORTH = [0, 480, 200, 260, 320, 500, 850, 950, 1000]
const DISTANCE = [1, -1].map((side) => Array.from({ length: W * H }, (_, i) => {
  const goal = DEN[-side as Side]
  return Math.abs((i % W) - (goal % W)) + Math.abs(Math.floor(i / W) - Math.floor(goal / W))
}))
/** 離對方獸穴越近越好，最後幾步特別重要。 */
const NEAR = Array.from({ length: 16 }, (_, d) => (12 - d) * 7 + (d <= 3 ? (4 - d) * 45 : 0))
function score(cells: Cells, side: Side): number {
  let total = 0
  for (let i = 0; i < cells.length; i++) {
    const v = cells[i]
    if (v) total += sideOf(v) * (WORTH[Math.abs(v)] + NEAR[DISTANCE[v > 0 ? 0 : 1][i]])
  }
  return total * side
}
function options(cells: Cells, side: Side): Move[] {
  const far = DISTANCE[side > 0 ? 0 : 1]
  const rank = ({ from, to }: Move): number => (cells[to] ? 1000 + WORTH[Math.abs(cells[to])] : 0) + far[from!] - far[to]
  return moves(cells, side).map((m) => ({ m, r: rank(m) })).sort((a, b) => b.r - a.r).map(({ m }) => m)
}

export const jungle: Rules = {
  layout: { w: W, h: H, spots: grid(W, H) },
  setup, moves,
  won: (cells, side, { to }) => (to === DEN[-side as Side] ? 'den' : cells.some((v) => v * side < 0) ? undefined : 'wiped'),
  stuck: 'lose',
  quiet: 100,
  engine: { options, score, trades: true, depth: 3, slack: { easy: 120, normal: 15 } },
}
