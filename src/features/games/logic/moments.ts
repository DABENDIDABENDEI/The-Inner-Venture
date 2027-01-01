// 棋盤上值得說一句的事：吃了大的、將軍、連成三四個、跳了一長串。給 AI 看的句子也在這裡組。
import { currentLocale, i18n, DEFAULT_LOCALE, type Locale } from '@/core/i18n'
import { DIRECTIONS, runThrough } from './boards/gomoku'
import { RULES, replay, type BoardId, type Side } from './boards'
import type { Match } from '../types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
/** 棋子上寫什麼。xiangqi 紅黑兩邊的字不一樣。 */
export function pieceFace(game: BoardId, kind: number, side: Side, locale: Locale = currentLocale()): string {
  const say = (key: string): string => i18n.global.t(`games.pieces.${key}`, {}, { locale })
  if (game === 'xiangqi') return say(`xiangqi.${side > 0 ? 'red' : 'black'}`)[kind - 1]
  return game === 'jungle' ? say('jungle')[kind - 1] : say(`${game}.${side > 0 ? 'first' : 'second'}`)
}
/** 給 AI 看的叫法。棋盤和規則是用中文寫給它的，英文介面也用中文的字，才不會混在一起。 */
export const pieceName = (game: BoardId, kind: number, side: Side): string => pieceFace(game, kind, side, currentLocale() === 'en' ? DEFAULT_LOCALE : currentLocale())
/** 吃掉哪些棋才值得說。 */
const BIG: Partial<Record<BoardId, number[]>> = { xiangqi: [4, 5, 6], jungle: [5, 6, 7, 8] }

/** 剛下的那顆連成幾個，兩頭各有沒有空位。 */
function longest(cells: number[], cell: number): { run: number; open: number } {
  return DIRECTIONS.map((d) => {
    const line = runThrough(cells, cell, d).sort((a, b) => a - b)
    const step = d[1] * 15 + d[0]
    const free = (i: number, by: number): boolean => cells[i + by] === 0 && Math.abs(((i + by) % 15) - (i % 15)) <= 1
    const [low, high] = [line[0], line.at(-1)!]
    const by = Math.abs(step)
    return { run: line.length, open: Number(free(low, -by)) + Number(free(high, by)) }
  }).sort((a, b) => b.run * 3 + b.open - a.run * 3 - a.open)[0]
}

/** 剛剛那一步發生了什麼，沒什麼就是空字串。 */
export function momentOf({ game, moves, mine }: Pick<Match, 'game' | 'moves' | 'mine'>, user: string): string {
  const move = moves.at(-1)
  if (!move) return ''
  const now = replay(game, moves)
  const side = -now.turn as Side
  const who = side === mine ? 'me' : 'them'
  const took = now.took.at(-1) ?? 0
  const say = (key: string, args: Record<string, unknown> = {}): string => t(`moment.${key}.${who}`, { user, ...args })
  if (took && BIG[game]?.includes(Math.abs(took))) {
    return say('took', { by: pieceName(game, Math.abs(now.cells[move.to]), side), piece: pieceName(game, Math.abs(took), -side as Side) })
  }
  if (now.check) return say('check')
  if (game === 'gomoku') {
    const { run, open } = longest(now.cells, move.to)
    if (run === 4 && open) return say('four')
    if (run === 3 && open === 2) return say('three')
  }
  return game === 'checkers' && (move.path?.length ?? 0) >= 3 ? say('leap', { n: move.path!.length + 1 }) : ''
}
/** 差多少分算是有一方領先。 */
const GAP: Record<BoardId, number> = { gomoku: 220, xiangqi: 260, checkers: 90, jungle: 280 }
/** 現在誰比較好，從角色那邊說。 */
export function leadOf({ game, moves, mine }: Pick<Match, 'game' | 'moves' | 'mine'>, user: string): string {
  const { cells } = replay(game, moves)
  const value = RULES[game].engine.score(cells, -mine as Side)
  return t(`lead.${value > GAP[game] ? 'ahead' : value < -GAP[game] ? 'behind' : 'even'}`, { user })
}
/** 「将死，小林获胜」。 */
export function endText({ end, mine, name }: Pick<Match, 'end' | 'mine' | 'name'>, user: string): string {
  if (!end) return ''
  const who = !end.winner ? 'draw' : end.winner === mine ? 'me' : 'them'
  return `${t(`ended.${end.why}`)}${t(`moment.end.${who}`, { user, name })}`
}
