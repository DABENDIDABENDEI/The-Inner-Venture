// 五子棋：15 × 15，先連成五個（或更多）的贏，沒有禁手。
import { grid, type Cells, type Move, type Rules, type Side } from './types'

const N = 15
export const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const
const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < N && y < N

/** 每一條連續五格；和每一格在哪幾條裡。 */
const LINES: number[][] = []
const LINES_AT: number[][] = Array.from({ length: N * N }, () => [])
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of DIRECTIONS) {
  if (!inside(x + dx * 4, y + dy * 4)) continue
  const line = Array.from({ length: 5 }, (_, i) => (y + dy * i) * N + x + dx * i)
  for (const cell of line) LINES_AT[cell].push(LINES.length)
  LINES.push(line)
}
/** 五格裡只有自己的 n 顆值多少。 */
const WORTH = [0, 1, 12, 90, 800, 100_000]
/** 下在這裡能連上、或能擋下的五格，值多少。 */
const ATTACK = [1, 14, 110, 1500, 1_000_000]
const BLOCK = [0, 10, 80, 1200, 400_000]
const MUST = 400_000

/** 某個方向上，從 cell 往兩邊連著的同色棋。 */
export function runThrough(cells: Cells, cell: number, [dx, dy]: readonly [number, number]): number[] {
  const side = cells[cell]
  const out = [cell]
  for (const sign of [1, -1]) {
    let [x, y] = [(cell % N) + dx * sign, Math.floor(cell / N) + dy * sign]
    while (inside(x, y) && cells[y * N + x] === side) {
      out.push(y * N + x)
      x += dx * sign
      y += dy * sign
    }
  }
  return out
}
/** 下在這裡連成的那五個（或更多），沒有就是空的。 */
export const fiveAt = (cells: Cells, cell: number): number[] => DIRECTIONS.map((d) => runThrough(cells, cell, d)).find((line) => line.length >= 5) ?? []
function hopeAt(cells: Cells, cell: number, side: Side): number {
  let total = 0
  for (const index of LINES_AT[cell]) {
    let mine = 0
    let theirs = 0
    for (const c of LINES[index]) {
      if (cells[c] === side) mine++
      else if (cells[c]) theirs++
    }
    if (!theirs) total += ATTACK[mine]
    if (!mine) total += BLOCK[theirs]
  }
  return total
}
/** 離棋子兩格以內的空位；一顆都沒有時就是正中間。 */
function nearby(cells: Cells): number[] {
  const near = new Set<number>()
  cells.forEach((v, i) => {
    if (!v) return
    const [x, y] = [i % N, Math.floor(i / N)]
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (inside(x + dx, y + dy) && !cells[(y + dy) * N + x + dx]) near.add((y + dy) * N + x + dx)
    }
  })
  return near.size || cells.some(Boolean) ? [...near] : [(N * N - 1) / 2]
}
const rankedAt = (cells: Cells, side: Side): { to: number; hope: number }[] => nearby(cells).map((to) => ({ to, hope: hopeAt(cells, to, side) })).sort((a, b) => b.hope - a.hope)
/** 棋子附近的每個空位，比較有用的在前面。 */
export const hopeful = (cells: Cells, side: Side): Move[] => rankedAt(cells, side).map(({ to }) => ({ to }))
/** 這顆棋最長連成幾個。 */
export const longestAt = (cells: Cells, cell: number): number => Math.max(...DIRECTIONS.map((d) => runThrough(cells, cell, d).length))
function options(cells: Cells, side: Side): Move[] {
  const ranked = rankedAt(cells, side)
  // 有人快連成五個時，其他地方都不用看。
  const pressing = ranked.filter((r) => r.hope >= MUST)
  return (pressing.length ? pressing : ranked.slice(0, 10)).map(({ to }) => ({ to }))
}
function score(cells: Cells, side: Side): number {
  let total = 0
  for (const line of LINES) {
    let mine = 0
    let theirs = 0
    for (const c of line) {
      if (cells[c] === side) mine++
      else if (cells[c]) theirs++
    }
    // 輪到自己走，同樣的形狀自己的比較值錢。
    if (!theirs) total += WORTH[mine] * 1.6
    else if (!mine) total -= WORTH[theirs]
  }
  return total
}

export const gomoku: Rules = {
  layout: { w: N, h: N, spots: grid(N, N) },
  setup: () => Array<number>(N * N).fill(0),
  moves: (cells) => cells.flatMap((v, to) => (v ? [] : [{ to }])),
  won: (cells, _, { to }) => (fiveAt(cells, to).length ? 'five' : undefined),
  stuck: 'draw',
  engine: { options, score, trades: false, depth: 2, slack: { easy: 260, normal: 25 } },
}
