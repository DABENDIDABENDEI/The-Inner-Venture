import type { BoardId } from '../logic/boards'
import type { Match, MatchSetup, Round, RoundSetup, WordId } from '../types'

/** 每種遊戲最多留幾個沒玩完的，超過就拿掉最久沒動的。 */
export const SAVES = 10

export interface GamesRepo {
  /** 所有棋局，最近動過的在前面。沒下完的就是存檔，每種棋最多留 SAVES 個。 */
  matches(): Promise<Match[]>
  /** 這種棋最近的一局，可能已經下完了。 */
  matchOf(game: BoardId): Promise<Match | undefined>
  /** 開新的一局；這種棋沒下完的留著當存檔，一步都沒下的拿掉。 */
  begin(setup: MatchSetup): Promise<Match>
  /** 改一局棋。棋局已經不在時什麼都不做。 */
  save(id: string, change: (match: Match) => void): Promise<void>
  /** 接著玩這個存檔：變成這種遊戲最近的一局。棋局和其他遊戲都用它。 */
  pick(id: string): Promise<void>
  /** 刪掉一局，棋局和其他遊戲都用它。 */
  drop(id: string): Promise<void>
  /** 猜詞、你畫我猜、二十問、真心話：和棋局一樣的四件事。 */
  rounds(): Promise<Round[]>
  roundOf(game: WordId): Promise<Round | undefined>
  open(setup: RoundSetup): Promise<Round>
  keep(id: string, change: (round: Round) => void): Promise<void>
}
