export type GameId = 'guess' | 'draw' | 'truth' | 'twenty'
export interface GameInfo { id: GameId; level: number; total: number; best?: string; ready: boolean }
export interface GuessLevel { no: number; hint: string; extra: string; answer: string }
export interface GameProgress { last: GameId; level: number }
