// 手寫字型很大，打開日記或信件時才載入需要的那一種；瀏覽器只會下載畫面上有的那些字。
// 三款都要繁體、簡體都齊，不然缺的字會混進別的字型。
import type { Hand } from './types'

interface Face { family: string; load(): Promise<unknown> }
const FACES: Record<Hand, { cn: Face; tw?: Face }> = {
  // 同一款文楷：繁體版的字形照台灣的寫法，簡體版分得比較細，要下載的少一半。
  neat: {
    cn: { family: 'LXGW WenKai', load: () => import('@chinese-fonts/lxgwwenkai/dist/LXGWWenKai-Regular/result.css') },
    tw: { family: 'LXGW WenKai TC', load: () => import('@fontsource/lxgw-wenkai-tc/400.css') },
  },
  round: { cn: { family: 'LXGW Marker Gothic', load: () => import('@fontsource/lxgw-marker-gothic/400.css') } },
  loose: { cn: { family: 'Yozai', load: () => import('@chinese-fonts/yozai/dist/Yozai-Regular/result.css') } },
}
const sheets = new Map<string, Promise<unknown>>()

/** 這段字要用的字型都載好才是 true。有一塊載不到就是 false，整段用一般字型，不要兩種字混在一起。 */
export async function handReady(hand: Hand, text: string): Promise<boolean> {
  if (!text.trim() || !document.fonts?.load) return true
  const { cn, tw } = FACES[hand]
  const face = (document.documentElement.lang === 'zh-TW' && tw) || cn
  try {
    if (!sheets.has(face.family)) sheets.set(face.family, face.load())
    await sheets.get(face.family)
    await document.fonts.load(`18px "${face.family}"`, text)
    return true
  } catch (err) {
    sheets.delete(face.family)
    console.warn('[paper] font failed', err)
    return false
  }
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
