// 電腦怎麼選下一步：往後想幾步，挑對自己最好的。難度越高想得越深、越少走偏。
import { keyOf, replay } from './replay'
import { RULES } from './rules'
import { apply, other, revert, type BoardId, type Cells, type Level, type Move, type Rules, type Side } from './types'

const WIN = 1_000_000
const TRADES = 6
/** ms：最多想多久；steps：最多往後想幾步。 */
export const LEVELS: Record<Level, { ms: number; steps?: number }> = { easy: { ms: 200, steps: 1 }, normal: { ms: 500 }, hard: { ms: 1000, steps: 12 } }

class OutOfTime extends Error {}
interface Hunt { rules: Rules; cells: Cells; until: number; count: number; trades: boolean }

/** 把吃來吃去算完，才不會停在剛吃掉、下一步就被吃回來的地方。 */
function settle(h: Hunt, side: Side, low: number, high: number, left: number): number {
  const still = h.rules.engine.score(h.cells, side)
  if (!h.trades || !left || still >= high) return still
  let best = Math.max(low, still)
  for (const move of h.rules.engine.options(h.cells, side)) {
    if (!h.cells[move.to]) continue
    const value = after(h, move, side, () => settle(h, other(side), -high, -best, left - 1))
    if (value >= high) return value
    if (value > best) best = value
  }
  return best
}
/** 走一步、算出價值、再退回來。 */
function after(h: Hunt, move: Move, side: Side, next: () => number): number {
  const took = apply(h.cells, move, side)
  const value = h.rules.won(h.cells, side, move, took) ? WIN : -next()
  revert(h.cells, move, took)
  return value
}
/** 越早贏越好、越晚輸越好。 */
const fade = (value: number): number => (value > WIN / 2 ? value - 1 : value < -WIN / 2 ? value + 1 : value)

function look(h: Hunt, side: Side, depth: number, low: number, high: number): number {
  if ((++h.count & 255) === 0 && performance.now() > h.until) throw new OutOfTime()
  if (depth <= 0) return settle(h, side, low, high, TRADES)
  const moves = h.rules.engine.options(h.cells, side)
  if (!moves.length) return h.rules.stuck === 'lose' ? -WIN : 0
  let best = -Infinity
  for (const move of moves) {
    const floor = Math.max(low, best)
    const value = fade(after(h, move, side, () => look(h, other(side), depth - 1, -high, -floor)))
    if (value > best) best = value
    if (best >= high) break
  }
  return best
}

interface Rated { move: Move; value: number }
/** 每一步各值多少。和最好的差超過 slack 的不用算準。 */
function rate(h: Hunt, side: Side, moves: Move[], depth: number, slack: number, seen: Map<string, number>): Rated[] {
  let best = -Infinity
  return moves.map((move) => {
    const floor = best - slack - 1
    let value = after(h, move, side, () => look(h, other(side), depth - 1, -Infinity, -floor))
    const took = apply(h.cells, move, side)
    const times = seen.get(keyOf(h.cells, other(side))) ?? 0
    revert(h.cells, move, took)
    // 走過的局面少走，再走一次就會變成和棋。
    if (times) value = times > 1 ? Math.min(value, -1) : value - 30
    if (value > best) best = value
    return { move, value }
  }).sort((a, b) => b.value - a.value)
}

export function choose(id: BoardId, moves: Move[], level: Level, random: () => number = Math.random): Move | undefined {
  const rules = RULES[id]
  const { cells, turn, seen, end } = replay(id, moves)
  if (end) return
  const legal = rules.moves(cells, turn)
  const same = (a: Move, b: Move): boolean => a.to === b.to && a.from === b.from
  const { engine } = rules
  let list = engine.options(cells, turn).filter((m) => legal.some((l) => same(l, m)))
  if (list.length < 2) return list[0] ?? legal[0]
  const { ms, steps = engine.depth } = LEVELS[level]
  const slack = level === 'hard' ? 0 : engine.slack[level]
  const until = performance.now() + ms
  let rated: Rated[] = list.map((move) => ({ move, value: 0 }))
  for (let depth = 1; depth <= steps; depth++) {
    try {
      // 第一輪一定算完，之後時間到就用上一輪的結果。
      const h: Hunt = { rules, cells: [...cells], until: depth === 1 ? Infinity : until, count: 0, trades: engine.trades && level !== 'easy' }
      rated = rate(h, turn, list, depth, slack, seen)
    } catch (err) {
      if (err instanceof OutOfTime) break
      throw err
    }
    list = rated.map((r) => r.move)
    if (Math.abs(rated[0].value) > WIN / 2 || performance.now() > until) break
  }
  const good = rated.filter((r) => r.value >= rated[0].value - slack)
  return good[Math.floor(random() * good.length)].move
}
