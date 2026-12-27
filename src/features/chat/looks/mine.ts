// 自訂的頭像框和氣泡：用自己的圖和顏色。你和他各一份，換成別的款式也會留著。
export interface MyFrame { imageId: string; scale: number; x: number; y: number }
export const CORNERS = ['tl', 'tr', 'bl', 'br'] as const
/** corner：圖放在角落當貼圖；full：整張圖當底，四個角不變形，中間拉長。 */
export const ART_MODES = ['corner', 'full'] as const
export interface MyBubble {
  bg: string; text: string; line: string; radius: number
  imageId?: string; art: (typeof ART_MODES)[number]
  corner: (typeof CORNERS)[number]; size: number
  slice: number; edge: number
}
export const MINE = 'mine'

/** 滑桿的範圍。讀到範圍外的值會收回來。 */
export const RANGES = {
  scale: [60, 160], x: [-30, 30], y: [-30, 30],
  radius: [0, 24], size: [20, 72], slice: [10, 48], edge: [4, 32],
} as const
export const NEW_FRAME = { scale: 100, x: 0, y: 0 }
export const NEW_BUBBLE: MyBubble = { bg: '#FFFFFF', text: '#2B2B2B', line: '#D9D9E3', radius: 14, art: 'corner', corner: 'bl', size: 36, slice: 30, edge: 12 }

const num = (key: keyof typeof RANGES, v: unknown, base: number): number => {
  const [min, max] = RANGES[key]
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : base
}
const color = (v: unknown, base: string): string => (typeof v === 'string' && /^#[\da-f]{6}$/i.test(v) ? v : base)
const one = <T extends string>(list: readonly T[], v: unknown, base: T): T => list.find((x) => x === v) ?? base

export function tidyFrame(v?: Partial<MyFrame>): MyFrame | undefined {
  if (!v?.imageId) return undefined
  return { imageId: String(v.imageId), scale: num('scale', v.scale, NEW_FRAME.scale), x: num('x', v.x, 0), y: num('y', v.y, 0) }
}
export function tidyBubble(v?: Partial<MyBubble>): MyBubble | undefined {
  if (!v) return undefined
  const base = NEW_BUBBLE
  return {
    bg: color(v.bg, base.bg), text: color(v.text, base.text), line: color(v.line, base.line), radius: num('radius', v.radius, base.radius),
    ...(v.imageId ? { imageId: String(v.imageId) } : {}),
    art: one(ART_MODES, v.art, base.art), corner: one(CORNERS, v.corner, base.corner), size: num('size', v.size, base.size),
    slice: num('slice', v.slice, base.slice), edge: num('edge', v.edge, base.edge),
  }
}

/** 給 [data-bubble='mine'] 用的變數，樣子寫在 bubbles.css。 */
export function bubbleVars(b: MyBubble, url?: string): Record<string, string> {
  return {
    '--my-bg': b.bg, '--my-text': b.text, '--my-line': b.line, '--my-radius': `${b.radius}px`, '--my-size': `${b.size}px`,
    '--my-slice': `${b.slice}%`, '--my-edge': `${b.edge}px`, '--my-art': url ? `url("${url}")` : 'none',
  }
}
/** 100% 時和內建的一樣大：畫布是頭像的 1.5 倍。x、y 是頭像寬度的百分比。 */
export function frameStyle(f: MyFrame): Record<string, string> {
  const w = f.scale * 1.5
  return { width: `${w}%`, height: `${w}%`, left: `${(100 - w) / 2 + f.x}%`, top: `${(100 - w) / 2 + f.y}%` }
}
