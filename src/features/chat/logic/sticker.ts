// 表情包：他寫 <sticker>名稱</sticker>，這裡找出是哪一張；你傳的也變成一則訊息。
import { i18n } from '@/core/i18n'
import { loadPacks, packs, recentStickers, type Sticker } from '../data/stickers'
import type { NewMessage } from '../types'
import type { Turn } from './turns'

const MARK = '\u0004'
const WRITTEN = /<sticker>([\s\S]*?)<\/sticker>/gi
/** 告訴他有哪些時最多列幾個。 */
const LISTED = 120

/** 列表、引用、通知上寫成一小段字。 */
export const stickerTag = (name: string): string => `[${name || i18n.global.t('chat.sticker.title')}]`
/** 傳出去的那則訊息要帶的。 */
export const sentSticker = ({ name, art, url, imageId }: Sticker): Pick<NewMessage, 'text' | 'sticker' | 'imageId'> =>
  ({ text: '', sticker: { name, ...(art ? { art } : {}), ...(url ? { url } : {}) }, ...(imageId ? { imageId } : {}) })

/** 角色可以用的，沒有名稱的認不出來，不算。 */
const usable = (): Sticker[] => packs.value.filter((p) => p.ai).flatMap((p) => p.items).filter((x) => x.name)
/** 有哪些可以用。太多時先列你最近用過的。回覆之前都會問一次，順便把清單讀好。 */
export async function stickerNames(): Promise<string> {
  await loadPacks()
  const mine = usable()
  const known = new Set(mine.map((x) => x.name))
  return [...new Set([...recentStickers().map((x) => x.name).filter((n) => known.has(n)), ...known])].slice(0, LISTED).join('、')
}

const bare = (s: string): string => s.replace(/[\s\p{P}\p{S}]|表情包?/gu, '').toLowerCase()
/** 兩個名稱有多像：0～1。 */
function alike(a: string, b: string): number {
  if (a.length > 1 && b.length > 1 && (a.includes(b) || b.includes(a))) return 0.9
  const same = [...new Set(a)].filter((c) => b.includes(c)).length
  return same / Math.max(new Set(a).size, new Set(b).size)
}
/** 名稱一樣的有好幾張時隨便挑一張。他寫得不完全一樣時找最像的，都不像就沒有。 */
export function findSticker(name: string, all = usable()): Sticker | undefined {
  const want = bare(name)
  if (!want) return
  const same = all.filter((x) => bare(x.name) === want)
  if (same.length) return same[Math.floor(Math.random() * same.length)]
  const [best] = all.map((x) => ({ x, score: alike(bare(x.name), want) })).filter((r) => r.score >= 0.5).sort((a, b) => b.score - a.score)
  return best?.x
}

/** 正在寫的時候畫面會一直重算，同一個名稱要一直是同一張。 */
const chosen = new Map<string, Sticker>()
function pick(name: string): Sticker | undefined {
  const known = chosen.get(name)
  if (known && usable().some((x) => x.id === known.id)) return known
  const found = findSticker(name)
  if (found) chosen.set(name, found)
  return found
}
/** 換成自成一行的記號。找不到的、關掉這個動作的直接拿掉；整段只有它時留著名稱，才不會變成什麼都沒說。 */
export function markStickers(raw: string, on: boolean): string {
  const marked = raw.replace(WRITTEN, (_, said: string) => (on && pick(said) ? `\n${MARK}${said.replace(/\s+/g, ' ').trim()}\n` : ''))
  return marked.trim() ? marked : raw.replace(WRITTEN, (_, said: string) => stickerTag(said.trim()))
}
export function liftSticker(line: Turn): Turn {
  if (!line.text.startsWith(MARK)) return line.text.includes(MARK) ? { ...line, text: line.text.replaceAll(MARK, '') } : line
  const sticker = pick(line.text.slice(1).trim())
  return sticker ? { ...line, text: '', sticker } : { ...line, text: stickerTag(line.text.slice(1).trim()) }
}
/** 下一次回覆重新挑。 */
export const forgetPicks = (): void => chosen.clear()

/** 正在打的字剛好是哪幾張的名稱（輸入框上面會提示）。 */
export function stickersFor(draft: string): Sticker[] {
  const text = bare(draft)
  if (!text || text.length > 8) return []
  return packs.value.filter((p) => !p.hidden).flatMap((p) => p.items).filter((x) => x.name && bare(x.name) === text).slice(0, 6)
}
