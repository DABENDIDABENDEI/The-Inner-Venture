// 在背景執行緒想下一步，畫面才不會卡住。
import { choose, type BoardId, type Level, type Move } from './boards'

export interface Question { ask: number; game: BoardId; moves: Move[]; level: Level }
export interface Answer { ask: number; move?: Move }

self.addEventListener('message', ({ data }: MessageEvent<Question>) => {
  const answer: Answer = { ask: data.ask, move: choose(data.game, data.moves, data.level) }
  self.postMessage(answer)
})
