// 打開 App 時接著上次的倒數；在別的畫面走完也會記錄。
import { watchMusic } from './music'
import { watchNoise } from './noise'
import { onEnd } from './rounds'
import { timer } from './timer'

export default function start(): void {
  timer.restore(onEnd)
  watchNoise()
  watchMusic()
}
