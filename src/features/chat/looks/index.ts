// 聊天裝扮：氣泡、頭像框、背景、字體大小。加新款式的做法見 docs/theming.md 的「聊天裝扮」。
import './room.css'
import './bubbles.css'
import './backdrops.css'

/** 你和他各用各的。 */
export type Side = 'me' | 'him'
export type Sides = Record<Side, string>
export interface ChatLook { size: number; bubble: Sides; frame: Sides; backdrop: string; photoId?: string }

/** 樣子寫在 bubbles.css 的 [data-bubble='…']。 */
export const BUBBLES = ['plain', 'glass', 'sky', 'ink', 'cat', 'note', 'night', 'sprout']
/** 樣子寫在 backdrops.css 的 [data-backdrop='…']。photo 是自己的圖。 */
export const BACKDROPS = ['plain', 'wallpaper', 'dusk', 'mint', 'night']
export const PHOTO = 'photo'

/** frames/ 裡的每張圖就是一個頭像框，檔名是 id。畫布 120×120，頭像是正中間半徑 40 的圓。 */
const files = import.meta.glob<string>('./frames/*.{svg,png,webp,gif}', { eager: true, query: '?url', import: 'default' })
export const FRAME_ART: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]))
export const NO_FRAME = 'none'
export const FRAMES = [NO_FRAME, ...Object.keys(FRAME_ART)]

/** 字體大小六段，第二段是標準。頭像跟著大一點點，不會和字差太多。 */
export const SIZES = [{ text: 14, face: 38 }, { text: 16, face: 40 }, { text: 18, face: 42 }, { text: 20, face: 44 }, { text: 22, face: 46 }, { text: 25, face: 49 }]

export const DEFAULT_LOOK: ChatLook = { size: 1, bubble: { me: 'plain', him: 'plain' }, frame: { me: NO_FRAME, him: NO_FRAME }, backdrop: 'plain' }

/** 款式被拿掉、或備份來自較新的版本時，認不得的換回預設。 */
export function tidyLook(saved?: Partial<ChatLook>): ChatLook {
  const known = (list: string[], id: string | undefined, fallback: string): string => (id && list.includes(id) ? id : fallback)
  const sides = (list: string[], v: Partial<Sides> | undefined, base: Sides): Sides => ({ me: known(list, v?.me, base.me), him: known(list, v?.him, base.him) })
  const photoId = saved?.photoId
  return {
    size: SIZES[saved?.size ?? -1] ? saved!.size! : DEFAULT_LOOK.size,
    bubble: sides(BUBBLES, saved?.bubble, DEFAULT_LOOK.bubble),
    frame: sides(FRAMES, saved?.frame, DEFAULT_LOOK.frame),
    backdrop: known(photoId ? [...BACKDROPS, PHOTO] : BACKDROPS, saved?.backdrop, DEFAULT_LOOK.backdrop),
    ...(photoId ? { photoId } : {}),
  }
}
/** 給聊天畫面最外層用的變數。 */
export const lookVars = ({ size }: ChatLook): Record<string, string> => ({ '--chat-text': `${SIZES[size].text}px`, '--chat-face': `${SIZES[size].face}px` })
