// 象棋：9 × 10，先手（紅）在下面。棋子編號見 KIND。
import { apply, grid, other, revert, sideOf, type Cells, type Move, type Rules, type Side } from './types'

const W = 9
const H = 10
export const KIND = { king: 1, advisor: 2, elephant: 3, horse: 4, rook: 5, cannon: 6, pawn: 7 } as const
const BACK = [5, 4, 3, 2, 1, 2, 3, 4, 5]
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const
const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H
const inPalace = (x: number, y: number, side: Side): boolean => x >= 3 && x <= 5 && (side > 0 ? y >= 7 : y <= 2)
const ownHalf = (y: number, side: Side): boolean => (side > 0 ? y >= 5 : y <= 4)

function setup(): Cells {
  const cells = Array<number>(W * H).fill(0)
  BACK.forEach((kind, x) => { cells[x] = -kind; cells[9 * W + x] = kind })
  for (const x of [1, 7]) { cells[2 * W + x] = -KIND.cannon; cells[7 * W + x] = KIND.cannon }
  for (let x = 0; x < W; x += 2) { cells[3 * W + x] = -KIND.pawn; cells[6 * W + x] = KIND.pawn }
  return cells
}

type Reach = (x: number, y: number) => void
/** 車、炮直走；炮要隔一顆才能吃。 */
function slide(cells: Cells, x: number, y: number, jump: boolean, add: Reach): void {
  for (const [dx, dy] of STRAIGHT) {
    let [cx, cy, over] = [x + dx, y + dy, false]
    for (; inside(cx, cy); cx += dx, cy += dy) {
      const hit = cells[cy * W + cx]
      if (!over && !hit) add(cx, cy)
      if (!hit) continue
      if (!jump || over) { add(cx, cy); break }
      over = true
    }
  }
}
function horse(cells: Cells, x: number, y: number, add: Reach): void {
  for (const [dx, dy] of STRAIGHT) {
    if (!inside(x + dx, y + dy) || cells[(y + dy) * W + x + dx]) continue
    for (const s of [1, -1]) add(x + dx * 2 + dy * s, y + dy * 2 + dx * s)
  }
}
/** 兩個將中間沒有棋時可以直接吃掉對方，等於不能面對面。 */
function facing(cells: Cells, x: number, y: number, side: Side, add: Reach): void {
  for (let cy = y - side; cy >= 0 && cy < H; cy -= side) {
    const hit = cells[cy * W + x]
    if (hit === -side * KIND.king) add(x, cy)
    if (hit) return
  }
}
function reach(cells: Cells, x: number, y: number, side: Side, add: Reach): void {
  const kind = Math.abs(cells[y * W + x])
  if (kind === KIND.king) {
    for (const [dx, dy] of STRAIGHT) if (inPalace(x + dx, y + dy, side)) add(x + dx, y + dy)
    facing(cells, x, y, side, add)
  } else if (kind === KIND.advisor) {
    for (const [dx, dy] of DIAGONAL) if (inPalace(x + dx, y + dy, side)) add(x + dx, y + dy)
  } else if (kind === KIND.elephant) {
    for (const [dx, dy] of DIAGONAL) if (inside(x + dx * 2, y + dy * 2) && ownHalf(y + dy * 2, side) && !cells[(y + dy) * W + x + dx]) add(x + dx * 2, y + dy * 2)
  } else if (kind === KIND.horse) horse(cells, x, y, add)
  else if (kind === KIND.pawn) {
    add(x, y - side)
    if (!ownHalf(y, side)) { add(x + 1, y); add(x - 1, y) }
  } else slide(cells, x, y, kind === KIND.cannon, add)
}
/** 不管會不會被將軍。 */
export function rough(cells: Cells, side: Side): Move[] {
  const out: Move[] = []
  for (let from = 0; from < cells.length; from++) {
    if (cells[from] * side <= 0) continue
    reach(cells, from % W, Math.floor(from / W), side, (x, y) => { if (inside(x, y) && cells[y * W + x] * side <= 0) out.push({ from, to: y * W + x }) })
  }
  return out
}
const checked = (cells: Cells, side: Side): boolean => rough(cells, other(side)).some((m) => cells[m.to] === side * KIND.king)
function moves(cells: Cells, side: Side): Move[] {
  return rough(cells, side).filter((m) => {
    const took = apply(cells, m, side)
    const bad = checked(cells, side)
    revert(cells, m, took)
    return !bad
  })
}

const WORTH = [0, 10_000, 200, 200, 420, 900, 460, 100]
/** 站在哪裡比較好：兵過河、馬和炮靠中間、將留在家。 */
function place(kind: number, x: number, y: number, side: Side): number {
  const ahead = side > 0 ? 9 - y : y
  const middle = 4 - Math.abs(4 - x)
  if (kind === KIND.pawn) return ahead > 4 ? 60 + middle * 12 + (ahead < 9 ? (ahead - 5) * 10 : -40) : (x === 4 ? 8 : 0)
  if (kind === KIND.horse) return middle * 6 + (ahead > 1 ? 12 : 0) + (ahead > 4 ? 14 : 0) - (ahead === 0 ? 10 : 0)
  if (kind === KIND.rook) return middle * 3 + (ahead > 0 ? 12 : 0) + (ahead > 4 ? 12 : 0)
  if (kind === KIND.cannon) return middle * 5 + (ahead > 6 ? -10 : 0)
  if (kind === KIND.king) return ahead * -20 - (x === 4 ? 0 : 8)
  return x === 4 ? 12 : 0
}
const PLACE = [1, -1].map((side) => Array.from({ length: 8 }, (_, kind) => Array.from({ length: W * H }, (__, i) => WORTH[kind] + place(kind, i % W, Math.floor(i / W), side as Side))))
function score(cells: Cells, side: Side): number {
  let total = 0
  for (let i = 0; i < cells.length; i++) if (cells[i]) total += sideOf(cells[i]) * PLACE[cells[i] > 0 ? 0 : 1][Math.abs(cells[i])][i]
  return total * side
}
/** 吃大的先看，其他看走過去有沒有比較好。 */
function options(cells: Cells, side: Side): Move[] {
  const table = PLACE[side > 0 ? 0 : 1]
  const rank = ({ from, to }: Move): number => {
    const kind = Math.abs(cells[from!])
    return (cells[to] ? 5000 + WORTH[Math.abs(cells[to])] * 10 - WORTH[kind] : 0) + table[kind][to] - table[kind][from!]
  }
  return rough(cells, side).map((m) => ({ m, r: rank(m) })).sort((a, b) => b.r - a.r).map(({ m }) => m)
}

export const xiangqi: Rules = {
  layout: { w: W, h: H, spots: grid(W, H) },
  setup, moves, checked,
  won: (_, __, ___, took) => (Math.abs(took) === KIND.king ? 'mate' : undefined),
  stuck: 'lose',
  quiet: 120,
  engine: { options, score, trades: true, depth: 2, slack: { easy: 90, normal: 12 } },
}
