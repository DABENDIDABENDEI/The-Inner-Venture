// 一局棋的小計算：輪到誰、能不能悔棋、戰績、設定。
import { readSetting, writeSetting } from '@/core/storage'
import { BOARD_IDS, type BoardId, type Level, type Side } from './boards'
import type { CharacterSummary } from '@/core/identity'
import type { Match, MatchSetup, Tally } from '../types'

export const turnAt = (ply: number): Side => (ply % 2 ? -1 : 1)
export const isMyTurn = (m: Match): boolean => !m.end && turnAt(m.moves.length) === m.mine
/** 退回到你上一次要走的時候，總共剩幾步；沒有可以退的就是 undefined。 */
export function undoTo(moves: number, mine: Side): number | undefined {
  for (let n = moves - 1; n >= 0; n--) if (turnAt(n) === mine) return n
  return undefined
}
export function tally(matches: Match[], of: (m: Match) => boolean): Tally {
  const out: Tally = { win: 0, lose: 0, draw: 0 }
  for (const m of matches) if (m.end && of(m)) out[outcome(m)] += 1
  return out
}
export const outcome = ({ end, mine }: Pick<Match, 'end' | 'mine'>): keyof Tally => (!end?.winner ? 'draw' : end.winner === mine ? 'win' : 'lose')

export type First = 'me' | 'them' | 'random'
export interface Choices { level: Level; brain: 'local' | 'api'; first: First; speak: boolean }
const SETUP = 'games.setup'
export const lastChoices = (): Choices => ({ level: 'normal', brain: 'local', first: 'me', speak: true, ...readSetting<Partial<Choices>>(SETUP, {}) })
export const keepChoices = (choices: Choices): void => writeSetting(SETUP, choices)
export const sideFor = (first: First): Side => ((first === 'random' ? Math.random() < 0.5 : first === 'me') ? 1 : -1)

/** 照選好的（或上次的）設定開一局。沒有角色就是和電腦下。canAsk：API 能用。 */
export const setupFor = (game: BoardId, him: CharacterSummary | undefined, form: Choices, canAsk: boolean, computer: string): MatchSetup =>
  ({ game, characterId: him?.id ?? '', name: him?.name ?? computer, level: form.level, brain: canAsk ? form.brain : 'local', mine: sideFor(form.first), speak: form.speak })

export const isBoard = (id: unknown): id is BoardId => (BOARD_IDS as readonly unknown[]).includes(id)
