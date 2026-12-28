import type { BoardId } from '../logic/boards'
import type { GameInfo, GameProgress, GuessLevel, Match, MatchSetup } from '../types'

export interface GamesRepo {
  list(): Promise<GameInfo[]>
  progress(): Promise<GameProgress>
  guessLevel(no: number): Promise<GuessLevel | undefined>
  finishGuess(no: number): Promise<void>
  /** 所有棋局，最近動過的在前面。每種棋最多一局還沒下完。 */
  matches(): Promise<Match[]>
  /** 這種棋最近的一局，可能已經下完了。 */
  matchOf(game: BoardId): Promise<Match | undefined>
  /** 開新的一局；這種棋還沒下完的那局會拿掉。 */
  begin(setup: MatchSetup): Promise<Match>
  /** 改一局棋。棋局已經不在時什麼都不做。 */
  save(id: string, change: (match: Match) => void): Promise<void>
}
