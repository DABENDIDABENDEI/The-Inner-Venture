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
