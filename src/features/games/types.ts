import type { BoardId, EndWhy, Level, Move, Side } from './logic/boards'
import type { Stroke } from './logic/strokes'

export type WordId = 'guess' | 'draw' | 'truth' | 'twenty'
export type GameId = WordId | BoardId

/** 玩的時候說的話。mark：這句是題目，畫面上會標出來。 */
export interface TalkLine { id: string; from: 'me' | 'them'; text: string; mark?: 'ask' }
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

/** 你，還是對方。 */
export type Host = 'me' | 'them'
export interface RoundSetup {
  game: WordId
  characterId: string
  name: string
  /** 誰出題（你畫我猜是誰畫圖、真心話是誰先回答）。 */
  host: Host
  /** 猜詞的提示、真心話的題目從哪裡來：內建題庫，或由角色出。 */
  source: 'local' | 'api'
}
/** 猜詞、你畫我猜、二十問、真心話的一局。 */
export interface Round extends RoundSetup {
  id: string
  /** 答案在題庫裡的編號。 */
  word?: string
  /** 二十問由你出題時，最後說出來的答案。 */
  answer?: string
  talk: TalkLine[]
  /** 用掉的次數：猜詞是提示、二十問是題數、你畫我猜是猜了幾次、真心話是回答了幾題。 */
  used: number
  /** 答案給你看了幾個字。 */
  shown: number
  /** 二十問：對方這句是問題還是猜答案。真心話：現在輪到誰回答。 */
  step?: 'ask' | 'guess' | Host
  /** 現在的題目。 */
  topic?: string
  strokes: Stroke[]
  /** 請對方加畫了幾次。 */
  redraws: number
  at: number
  /** 真心話沒有輸贏，是 done。 */
  end?: 'win' | 'lose' | 'done'
}
