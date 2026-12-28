// 一局棋只存走過的每一步；要看現在的局面時從頭走一遍。
import { RULES } from './rules'
import { apply, other, sideOf, type BoardId, type Cells, type End, type Move, type Side } from './types'

export interface Played {
  cells: Cells
  /** 輪到誰。 */
  turn: Side
  end?: End
  /** 輪到的那一方正被將軍。 */
  check: boolean
  /** 每一步吃掉的棋，沒吃就是 0。 */
  took: number[]
  /** 出現過的局面和次數。 */
  seen: Map<string, number>
}
export const keyOf = (cells: Cells, turn: Side): string => `${turn}|${cells.join()}`

/** 同一個局面出現三次：從第一次到現在每一步都在將軍的一方輸，都有或都沒有就是和棋。 */
function repeated(keys: string[], checks: boolean[], turn: Side): End {
  const first = keys.indexOf(keys.at(-1)!)
  const always = (side: Side): boolean => {
    const mine = checks.slice(first).filter((_, i, all) => ((all.length - 1 - i) % 2 === 0) === (side !== turn))
    return mine.length > 0 && mine.every(Boolean)
  }
  const [last, next] = [always(other(turn)), always(turn)]
  return last === next ? { winner: 0, why: 'repeat' } : { winner: last ? turn : other(turn), why: 'perpetual' }
}

export function replay(id: BoardId, moves: Move[]): Played {
  const rules = RULES[id]
  const cells = rules.setup()
  let turn: Side = 1
  let quiet = 0
  let end: End | undefined
  const took: number[] = []
  const keys = [keyOf(cells, turn)]
  const checks: boolean[] = []
  const seen = new Map([[keys[0], 1]])
  for (const move of moves) {
    const taken = apply(cells, move, turn)
    took.push(taken)
    quiet = taken ? 0 : quiet + 1
    const why = rules.won(cells, turn, move, taken)
    if (why) end = { winner: turn, why }
    turn = other(turn)
    checks.push(!!rules.checked?.(cells, turn))
    if (end) break
    const key = keyOf(cells, turn)
    keys.push(key)
    seen.set(key, (seen.get(key) ?? 0) + 1)
    if (seen.get(key)! >= 3) end = repeated(keys, checks, turn)
    else if (rules.quiet && quiet >= rules.quiet) end = { winner: 0, why: 'quiet' }
    if (end) break
  }
  const check = checks.at(-1) ?? false
  if (!end && !rules.moves(cells, turn).length) {
    end = rules.stuck === 'draw' ? { winner: 0, why: 'full' } : { winner: other(turn), why: check ? 'mate' : 'stuck' }
  }
  return { cells, turn, end, check, took, seen }
}

/** 畫面上的一顆棋。id 從頭到尾不變，移動時才有動畫。 */
export interface PieceNow { id: number; cell: number; kind: number; side: Side }
export function piecesAfter(id: BoardId, moves: Move[]): PieceNow[] {
  const at = new Map<number, PieceNow>()
  let next = 0
  const put = (cell: number, piece: number): void => { at.set(cell, { id: next++, cell, kind: Math.abs(piece), side: sideOf(piece) }) }
  RULES[id].setup().forEach((v, cell) => { if (v) put(cell, v) })
  moves.forEach(({ from, to }, i) => {
    if (from === undefined) { put(to, i % 2 ? -1 : 1); return }
    const piece = at.get(from)
    at.delete(from)
    if (piece) at.set(to, { ...piece, cell: to })
  })
  return [...at.values()].sort((a, b) => a.id - b.id)
}
