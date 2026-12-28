// 四種棋共用的型別。棋盤是一排數字：0 是空的，正數是先手的棋，負數是後手的棋，絕對值是哪一種棋。
export const BOARD_IDS = ['gomoku', 'xiangqi', 'checkers', 'jungle'] as const
export type BoardId = (typeof BOARD_IDS)[number]
export type Side = 1 | -1
export type Cells = number[]
export type Level = 'easy' | 'normal' | 'hard'

/** from 沒寫就是放一顆新的棋；path 是跳棋連跳時中間停過的格子。 */
export interface Move { to: number; from?: number; path?: number[] }

/** five 連成五個；mate 將死；stuck 無路可走；den 進獸穴；wiped 吃光；home 先到對面；full 下滿；repeat 局面重複；perpetual 一直將軍；quiet 太久沒吃子；resign 認輸 */
export type EndWhy = 'five' | 'mate' | 'stuck' | 'den' | 'wiped' | 'home' | 'full' | 'repeat' | 'perpetual' | 'quiet' | 'resign'
/** winner 0 是和棋。 */
export interface End { winner: Side | 0; why: EndWhy }

export interface Spot { x: number; y: number }
/** 棋盤大小（以一格為單位）和每個格子的中心。先手在下面。 */
export interface Layout { w: number; h: number; spots: Spot[] }

export interface Rules {
  layout: Layout
  setup: () => Cells
  /** 可以走的每一步。 */
  moves: (cells: Cells, side: Side) => Move[]
  /** side 剛走完 move（took 是吃掉的棋），是不是贏了。 */
  won: (cells: Cells, side: Side, move: Move, took: number) => EndWhy | undefined
  /** 沒有地方可以走時算輸還是和。 */
  stuck: 'lose' | 'draw'
  /** 雙方合計幾步沒吃子就和棋；跳棋、五子棋沒有。 */
  quiet?: number
  /** side 是不是正被將軍。 */
  checked?: (cells: Cells, side: Side) => boolean
  engine: Engine
}

/** 電腦下棋用的。 */
export interface Engine {
  /** 值得考慮的走法，好的排前面。 */
  options: (cells: Cells, side: Side) => Move[]
  /** 目前局面對 side 有多好。 */
  score: (cells: Cells, side: Side) => number
  /** 算到底以後，還要不要把連續吃子算完。 */
  trades: boolean
  /** 一般難度想幾步。 */
  depth: number
  /** 簡單、一般難度時，差多少分以內的走法都可能選。 */
  slack: { easy: number; normal: number }
}

export const other = (side: Side): Side => -side as Side
export const sideOf = (piece: number): Side => (piece > 0 ? 1 : -1)
/** 走一步，回傳被吃掉的棋。 */
export function apply(cells: Cells, { from, to }: Move, side: Side): number {
  const took = cells[to]
  cells[to] = from === undefined ? side : cells[from]
  if (from !== undefined) cells[from] = 0
  return took
}
export function revert(cells: Cells, { from, to }: Move, took: number): void {
  if (from !== undefined) cells[from] = cells[to]
  cells[to] = took
}
/** 方格棋盤每一格的中心。 */
export const grid = (w: number, h: number): Spot[] => Array.from({ length: w * h }, (_, i) => ({ x: (i % w) + 0.5, y: Math.floor(i / w) + 0.5 }))
