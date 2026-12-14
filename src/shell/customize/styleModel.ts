// App 圖示和組件的外觀設定（編輯模式的「自訂外觀」）。純函式：算出要套在元素上的 CSS 變數。
export type ItemKind = 'app' | 'widget'
/** 組件大小：auto＝跟著螢幕高度自動縮（見 HomeScreen 的 --widget-zoom），其他是固定比例。 */
export type WidgetSize = 'auto' | 's' | 'm' | 'l'
export const WIDGET_ZOOM: Record<Exclude<WidgetSize, 'auto'>, number> = { s: 0.78, m: 0.88, l: 1 }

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
  size: WidgetSize
}

export const SWATCHES = {
  bc: ['#C8D7FF', '#FFFFFF', '#FFC6DD', '#A8E6F0', '#F2D28C'],
  tint: ['#FFFFFF', '#8FA6F0', '#FFC6DD', '#A8E6F0', '#121A3E'],
  icon: ['#E8F1F2', '#C8D7FF', '#FFC6DD', '#F2D28C', '#121A3E'],
} as const

export function baseStyle(kind: ItemKind): ItemStyle {
  const w = kind === 'widget'
  return {
    bw: 1, bc: '#C8D7FF', glow: w ? 10 : 8, alpha: w ? 10 : 12, radius: w ? 26 : 20, tint: '#FFFFFF', icon: '#E8F1F2',
    label: true, fill: 'grad', src: 'line', img: '', fit: 'cover', imgOp: 100, css: '', size: 'auto',
  }
}

export function hexA(hex: string, a: number): string {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xFFFFFF
  const v = Math.max(0, Math.min(1, a))
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Number(v.toFixed(2))})`
}

/** 只回傳使用者改過的部分對應的 CSS 變數；沒改過的地方交給主題預設。 */
export function styleVars(own: Partial<ItemStyle>, kind: ItemKind): Record<string, string> {
  // 大小不是外觀：只改了大小時照樣跟隨主題。
  const { size: _size, ...rest } = own
  if (!Object.keys(rest).length) return {}
  const s = { ...baseStyle(kind), ...own }
  const a = s.alpha / 100
  return {
    '--it-bw': `${s.bw}px`,
    '--it-bc': hexA(s.bc, 0.6),
    '--it-radius': `${s.radius}px`,
    '--it-bg': s.fill === 'solid' ? hexA(s.tint, a) : `linear-gradient(145deg, ${hexA(s.tint, a * 1.6)}, ${hexA(s.tint, a * 0.45)})`,
    '--it-shadow': `inset 0 0 14px rgba(170, 190, 255, 0.12), inset 0 -2px 6px rgba(255, 255, 255, 0.06), 0 0 1px ${hexA(s.bc, 0.9)}, 0 0 ${s.glow}px ${hexA(s.bc, 0.6)}, 0 0 ${Math.round(s.glow * 2.6)}px ${hexA(s.bc, 0.28)}`,
    '--it-color': s.icon,
  }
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
