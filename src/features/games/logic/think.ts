// 電腦想下一步。平常在背景執行緒想；瀏覽器不支援或載入失敗時直接在這裡想。
import { choose, type BoardId, type Level, type Move } from './boards'
import type { Answer, Question } from './think.worker'

let worker: Worker | undefined
let broken = typeof Worker === 'undefined'
let asked = 0

function start(): Worker {
  return new Worker(new URL('./think.worker.ts', import.meta.url), { type: 'module' })
}
export async function think(game: BoardId, moves: Move[], level: Level): Promise<Move | undefined> {
  if (broken) return choose(game, moves, level)
  try {
    return await new Promise<Move | undefined>((resolve, reject) => {
      const ask = ++asked
      worker ??= start()
      const used = worker
      const hear = ({ data }: MessageEvent<Answer>): void => {
        if (data.ask !== ask) return
        used.removeEventListener('message', hear)
        resolve(data.move)
      }
      used.addEventListener('message', hear)
      used.addEventListener('error', reject, { once: true })
      // 畫面上的棋步是響應式物件，不能直接傳過去。
      const question: Question = { ask, game, level, moves: JSON.parse(JSON.stringify(moves)) as Move[] }
      used.postMessage(question)
    })
  } catch (err) {
    console.warn('[games] worker failed', err)
    broken = true
    rest()
    return choose(game, moves, level)
  }
}
/** 離開棋盤時收掉。 */
export function rest(): void {
  worker?.terminate()
  worker = undefined
}
