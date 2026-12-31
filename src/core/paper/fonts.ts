// 手寫字型很大，打開日記或信件時才載入需要的那一種；瀏覽器只會下載畫面上有的那些字。載不到就用系統的楷體。
import type { Hand } from './types'

const FILES: Record<Hand, () => Promise<unknown>[]> = {
  neat: () => [import('@fontsource/lxgw-wenkai-tc/400.css')],
  round: () => [import('@fontsource/lxgw-marker-gothic/400.css')],
  // 龍藏體只有簡體，芫荽只有繁體，兩個一起用。
  loose: () => [import('@fontsource/long-cang/400.css'), import('@fontsource/iansui/400.css')],
}
const done = new Set<Hand>()
export function loadHand(hand: Hand): void {
  if (done.has(hand)) return
  done.add(hand)
  Promise.all(FILES[hand]()).catch((err) => {
    done.delete(hand)
    console.warn('[paper] font failed', err)
  })
}

let round = false
/** 布章和標籤用的粗圓體：中文是昭源環方，數字和英文是 Fredoka。變數是 --font-round。 */
export function loadRound(): void {
  if (round) return
  round = true
  Promise.all([import('@fontsource/chiron-goround-tc/700.css'), import('@fontsource/fredoka/latin-600.css')]).catch((err) => {
    round = false
    console.warn('[paper] font failed', err)
  })
}
