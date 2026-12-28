// 由 API 走棋：把棋盤和能走的每一步寫成文字，讓模型選一個編號。只有列出來的才能選，所以不會走錯規則。
import { i18n } from '@/core/i18n'
import { apply, other, replay, revert, RIVER, RULES, TRAPS, DEN, type BoardId, type Cells, type Move, type Side } from './boards'
import { hopeful, longestAt } from './boards/gomoku'
import type { Match } from '../types'
import { momentOf, pieceName } from './moments'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.ask.${key}`, args)
const COLUMNS = 'ABCDEFGHIJKLMNO'
const MAX = 60

/** 一排一排的格子編號。 */
function rowsOf(game: BoardId): number[][] {
  const rows = new Map<number, number[]>()
  RULES[game].layout.spots.forEach(({ y }, cell) => rows.set(y, [...(rows.get(y) ?? []), cell]))
  return [...rows.values()]
}
/** 位置的名字：跳棋是「第幾排-第幾個」，其他是「列字母＋行數」。 */
export function nameOf(game: BoardId, cell: number): string {
  if (game === 'checkers') {
    const rows = rowsOf(game)
    const row = rows.findIndex((r) => r.includes(cell))
    return `${row + 1}-${rows[row].indexOf(cell) + 1}`
  }
  const { w } = RULES[game].layout
  return `${COLUMNS[cell % w]}${Math.floor(cell / w) + 1}`
}
function cellText(game: BoardId, cells: Cells, cell: number): string {
  const v = cells[cell]
  const side: Side = v > 0 ? 1 : -1
  if (game === 'gomoku' || game === 'checkers') return v ? (side > 0 ? '●' : '○') : '·'
  if (v) return t(`mark.${game}.${side > 0 ? 'one' : 'two'}`) + pieceName(game, Math.abs(v), side)
  if (game === 'jungle' && RIVER.has(cell)) return t('mark.river')
  if (game === 'jungle' && [...TRAPS[1], ...TRAPS[-1]].includes(cell)) return t('mark.trap')
  if (game === 'jungle' && [DEN[1], DEN[-1]].includes(cell)) return t('mark.den')
  return '··'
}
export function boardText(game: BoardId, cells: Cells): string {
  const rows = rowsOf(game)
  if (game === 'checkers') return rows.map((row, i) => `${String(i + 1).padStart(2)} ${' '.repeat(13 - row.length)}${row.map((c) => cellText(game, cells, c)).join(' ')}`).join('\n')
  const { w } = RULES[game].layout
  const wide = game === 'gomoku' ? 1 : 2
  const head = `   ${[...COLUMNS.slice(0, w)].map((c) => c.padEnd(wide)).join(' ')}`
  return [head, ...rows.map((row, i) => `${String(i + 1).padStart(2)} ${row.map((c) => cellText(game, cells, c)).join(' ')}`)].join('\n')
}
export function moveText(game: BoardId, cells: Cells, { from, to }: Move): string {
  if (from === undefined) return nameOf(game, to)
  const piece = game === 'checkers' ? '' : `${pieceName(game, Math.abs(cells[from]), cells[from] > 0 ? 1 : -1)} `
  return `${piece}${nameOf(game, from)}→${nameOf(game, to)}`
}
/** 走這步會怎樣。只寫事實，選哪一步由模型決定。 */
export function factsOf(game: BoardId, cells: Cells, move: Move, side: Side): string[] {
  const rules = RULES[game]
  const out: string[] = []
  const took = apply(cells, move, side)
  if (rules.won(cells, side, move, took)) out.push(t('fact.win'))
  if (took) out.push(t('fact.took', { piece: pieceName(game, Math.abs(took), other(side)) }))
  if (rules.checked?.(cells, other(side))) out.push(t('fact.check'))
  if (rules.engine.trades && rules.moves(cells, other(side)).some((m) => m.to === move.to)) out.push(t('fact.risk'))
  if (game === 'gomoku') {
    const mine = longestAt(cells, move.to)
    if (mine > 1) out.push(t('fact.run', { n: mine }))
    cells[move.to] = other(side)
    const theirs = longestAt(cells, move.to)
    cells[move.to] = side
    if (theirs > 2) out.push(t('fact.block', { n: theirs }))
  }
  revert(cells, move, took)
  if (game === 'checkers') {
    const { spots } = rules.layout
    const rows = Math.round(((spots[move.from!].y - spots[move.to].y) * side) / (Math.sqrt(3) / 2))
    out.push(rows > 0 ? t('fact.ahead', { n: rows }) : rows < 0 ? t('fact.behind', { n: -rows }) : t('fact.aside'))
  }
  return out
}
/** 不管的話下一步可能被吃的棋。 */
export function threatened(game: BoardId, cells: Cells, side: Side): string[] {
  if (!RULES[game].engine.trades) return []
  const hit = new Set(RULES[game].moves(cells, other(side)).map((m) => m.to).filter((to) => cells[to]))
  return [...hit].map((cell) => `${pieceName(game, Math.abs(cells[cell]), side)} ${nameOf(game, cell)}`)
}
/** 給模型選的走法。五子棋只列棋子附近的，跳棋太多時先列往前的。 */
export function picksFor({ game, moves }: Pick<Match, 'game' | 'moves'>): Move[] {
  const { cells, turn } = replay(game, moves)
  if (game === 'gomoku') return hopeful(cells, turn).slice(0, MAX)
  const { spots } = RULES[game].layout
  const legal = RULES[game].moves(cells, turn)
  if (game === 'checkers') legal.sort((a, b) => (spots[a.to].y - spots[a.from!].y - spots[b.to].y + spots[b.from!].y) * turn)
  return legal.slice(0, game === 'checkers' ? MAX : undefined)
}
/** 接在提示詞後面的棋盤、走法和回答格式。 */
export function sheetFor(match: Match, picks: Move[], user: string): string {
  const { game, moves, speak } = match
  const { cells, turn } = replay(game, moves)
  const last = moves.at(-1)
  const before = last && replay(game, moves.slice(0, -1)).cells
  const list = picks.map((m, i) => {
    const facts = factsOf(game, cells, m, turn)
    return `${i + 1}. ${moveText(game, cells, m)}${facts.length ? `（${facts.join('、')}）` : ''}`
  })
  const danger = threatened(game, cells, turn)
  return [
    `${t(game === 'checkers' ? 'boardStar' : 'board')}${t(`legend.${game}`)}`, boardText(game, cells), '',
    ...(last && before ? [`${t('last', { user, move: moveText(game, before, last) })}${momentOf(match, user)}`, ''] : []),
    ...(danger.length ? [t('danger', { list: danger.join('、') }), ''] : []),
    t('list'), ...list, '',
    t('format') + t(speak ? 'talk' : 'quiet'),
  ].join('\n')
}
/** 模型選了哪一步、順便說了什麼。 */
export function readPick(answer: string, picks: Move[]): { move?: Move; text: string } {
  const found = answer.match(/<move>\D{0,4}(\d+)/i) ?? answer.match(/^\s*(\d+)/)
  return { move: found ? picks[Number(found[1]) - 1] : undefined, text: answer.replace(/<move>[^<]*(<\/move>)?/gi, '').replace(/^\s*\d+[.、]?\s*$/m, '').trim() }
}
