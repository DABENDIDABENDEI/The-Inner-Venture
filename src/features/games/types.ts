import type { BoardId, EndWhy, Level, Move, Side } from './logic/boards'

export type WordId = 'guess' | 'draw' | 'truth' | 'twenty'
export type GameId = WordId | BoardId
export interface GameInfo { id: WordId; level: number; total: number; best?: string; ready: boolean }
export interface GuessLevel { no: number; hint: string; extra: string; answer: string }
export interface GameProgress { last: WordId; level: number }

/** 下棋時說的話。 */
export interface TalkLine { id: string; from: 'me' | 'them'; text: string }
export interface MatchSetup {
  game: BoardId
  characterId: string
  /** 角色刪掉以後還看得到是和誰下的。 */
  name: string
  level: Level
  /** 對手的棋由誰走：內建電腦，或你接的 API。 */
  brain: 'local' | 'api'
  /** 你是先手還是後手。 */
  mine: Side
  /** 角色會不會自己說話。 */
  speak: boolean
}
export interface Match extends MatchSetup {
  id: string
  moves: Move[]
  talk: TalkLine[]
  /** 角色自己開口的次數，和上次是在第幾步。 */
  spoke: number
  spokeAt: number
  /** 最後一次動到的時間。 */
  at: number
  end?: { winner: Side | 0; why: EndWhy }
  /** 已經提醒過還沒下完。 */
  reminded?: boolean
}
export interface Tally { win: number; lose: number; draw: number }
