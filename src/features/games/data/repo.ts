import type { GameInfo, GameProgress, GuessLevel } from '../types'

export interface GamesRepo {
  list(): Promise<GameInfo[]>
  progress(): Promise<GameProgress>
  guessLevel(no: number): Promise<GuessLevel | undefined>
  finishGuess(no: number): Promise<void>
}
