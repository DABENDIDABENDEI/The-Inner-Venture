// 桌布和照片畫什麼：照文字挑一個場景；沒寫配色時照角色固定配一種。
import { hashOf, sceneOf, type Scene } from '@/core/scenes'
import { TONES, type Look, type Tone } from '../types'

/** 整張風景的。其他（食物、貓、杯子）用小插圖。 */
export const VIEWS = ['night', 'sea', 'rain', 'town', 'plant', 'sky', 'window', 'hill'] as const
export type View = (typeof VIEWS)[number]
const isView = (s: Scene): s is View => (VIEWS as readonly string[]).includes(s)

export const toneOf = (id: string, look?: Look): Tone => look?.tone ?? TONES[hashOf(id) % TONES.length]
export const viewOf = (what: string): View | undefined => { const s = sceneOf(what); return isView(s) ? s : undefined }
/** 沒寫桌布的手機也各有一張。 */
export const wallOf = (id: string, look?: Look): View => viewOf(look?.wall || id) ?? VIEWS[hashOf(look?.wall || id) % VIEWS.length]
/** 照片的顏色跟著內容變，一整格才不會都一樣。 */
export const shotTone = (what: string): Tone => TONES[hashOf(`${what}·`) % TONES.length]
