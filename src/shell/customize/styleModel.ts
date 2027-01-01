// App 圖示和組件的外觀設定（編輯模式的「自訂外觀」）。純函式：算出要套在元素上的 CSS 變數。
import type { PackId } from '../packs/packs'

export type ItemKind = 'app' | 'widget'

/** 平面、水滴、霧面。樣子寫在 packs/tile.css。 */
export const MATERIALS = ['auto', 'flat', 'drop', 'frost'] as const
export type Material = (typeof MATERIALS)[number]
export const FADE_MAX = 80

export interface ItemStyle {
  bw: number
  bc: string
  glow: number
  alpha: number
  radius: number
  tint: string
  icon: string
  label: boolean
  fill: 'grad' | 'solid'
  src: 'line' | 'img'
  img: string
  fit: 'cover' | 'center'
  imgOp: number
  css: string
  /** 圖示透明度：0 是實的，越大越透。 */
  fade: number
  /** 圖示底板的質感；auto 照套組。 */
  mat: Material
  /** 自己取的名字；空的就用 App 原本的名字。 */
  name: string
  /** 換上的圖示（見 packs 的 ArtId）；空的就跟著套組。 */
  art: string
  /** 組件單獨用哪一套；沒有就跟著首頁。 */
  pack?: PackId
}

/** 會變成 CSS 變數的欄位；只改名字、圖示或套組時不該動到顏色和邊框。 */
const LOOK_KEYS = ['bw', 'bc', 'glow', 'alpha', 'radius', 'tint', 'icon', 'fill'] as const

export const SWATCHES = {
  bc: ['#C8D7FF', '#FFFFFF', '#FFC6DD', '#A8E6F0', '#F2D28C'],
  tint: ['#28376C', '#FFFFFF', '#8FA6F0', '#FFC6DD', '#A8E6F0', '#121A3E'],
  icon: ['#E8F1F2', '#C8D7FF', '#FFC6DD', '#F2D28C', '#121A3E'],
} as const

/** 和主題預設的卡片（平面底色、發光外框）一致（tokens 的 data-screen='home'），只改一項時其他部分才不會變樣。 */
export function baseStyle(): ItemStyle {
  return {
    bw: 1, bc: '#C8D7FF', glow: 10, alpha: 52, radius: 18, tint: '#28376C', icon: '#E8F1F2',
    label: true, fill: 'solid', src: 'line', img: '', fit: 'cover', imgOp: 100, css: '', name: '', art: '', fade: 0, mat: 'auto',
  }
}

export function hexA(hex: string, a: number): string {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xFFFFFF
  const v = Math.max(0, Math.min(1, a))
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Number(v.toFixed(2))})`
}

/** 只回傳使用者改過的部分對應的 CSS 變數；沒改過的地方交給主題預設。 */
export function styleVars(own: Partial<ItemStyle>): Record<string, string> {
  if (!LOOK_KEYS.some((k) => own[k] !== undefined)) return {}
  const s = { ...baseStyle(), ...own }
  const a = s.alpha / 100
  return {
    '--it-bw': `${s.bw}px`,
    '--it-bc': hexA(s.bc, 0.6),
    '--it-radius': `${s.radius}px`,
    '--it-bg': s.fill === 'solid' ? hexA(s.tint, a) : `linear-gradient(145deg, ${hexA(s.tint, a * 1.6)}, ${hexA(s.tint, a * 0.45)})`,
    '--it-tint': hexA(s.tint, a),
    '--it-shadow': s.glow <= 0 ? 'none' : `0 0 1px ${hexA(s.bc, 0.9)}, 0 0 ${s.glow}px ${hexA(s.bc, 0.6)}, 0 0 ${Math.round(s.glow * 2.6)}px ${hexA(s.bc, 0.28)}`,
    '--it-color': s.icon,
  }
}

/** 圖示底板要掛的屬性：質感、底板顏色、是不是畫出來的圖，以及透明度。主題碼可能是別人給的，值都要檢查。 */
export function tileAttrs(own: Partial<ItemStyle>, tone?: string, drawn = false): Record<string, unknown> {
  const mat = own.mat && own.mat !== 'auto' && MATERIALS.includes(own.mat) ? own.mat : undefined
  const fade = Math.max(0, Math.min(FADE_MAX, Number(own.fade) || 0))
  return { 'data-mat': mat, 'data-plate': tone, 'data-drawn': drawn ? '' : undefined, style: fade ? { opacity: 1 - fade / 100 } : undefined }
}

/** 組件用圖片當底：圖片上蓋一層深色，透明度越低蓋得越深。 */
export function widgetImageBg(img: string, opacity: number): string {
  const veil = Number((1 - Math.max(0, Math.min(100, opacity)) / 100).toFixed(2))
  return `linear-gradient(rgba(14, 20, 51, ${veil}), rgba(14, 20, 51, ${veil})), url("${cssAttr(img)}") center / cover no-repeat`
}

/** 使用者寫的 CSS 只能是「屬性: 值;」：拿掉會跳出區塊或載入外部東西的寫法。 */
export function sanitizeDecls(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/[{}<>@\\]/g, '')
    .replace(/url\s*\(/gi, '')
    .replace(/expression\s*\(/gi, '')
    .trim()
}

/** 整頁的進階 CSS：去掉 </style> 和 @import，其他照原樣（使用者自己負責）。 */
export function sanitizeSheet(css: string): string {
  return css.replace(/<\/?\s*style/gi, '').replace(/@import[^;]*;?/gi, '')
}

export function cssAttr(value: string): string {
  return value.replace(/["\\]/g, '')
}
