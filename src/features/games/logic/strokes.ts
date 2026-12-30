// 你畫我猜的筆畫。畫面是 100×100 的方格，每一筆是一串座標，所以存起來很小，大小怎麼變都清楚。
export interface Stroke { /** 第幾支筆 */ c: number; /** 粗細 */ w: number; /** x、y 輪流排 */ p: number[] }
/** 筆的顏色在 tokens-shape.css 的 --pen-*。 */
export const PENS = ['ink', 'red', 'orange', 'green', 'blue'] as const
export const WIDTHS = [1.2, 2.4, 5] as const
const MAX_STROKES = 60
const MAX_POINTS = 400

const fit = (n: number): number => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10
export const pathOf = ({ p }: Stroke): string => {
  // 只點一下時畫一個點。
  if (p.length === 2) return `M${p[0]} ${p[1]}h.01`
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`
  return d
}
/** 加一點；離上一點太近就不記。 */
export function addPoint(stroke: Stroke, x: number, y: number): boolean {
  const { p } = stroke
  if (p.length && Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 0.7) return false
  p.push(fit(x), fit(y))
  return true
}

type Point = [number, number]
/** 經過每一點的平滑曲線，拆成小段。 */
function smooth(pts: Point[]): Point[] {
  if (pts.length < 3) return pts
  const out: Point[] = [pts[0]]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    for (let s = 1; s <= 8; s++) {
      const t = s / 8
      const at = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
      out.push([at(0), at(1)])
    }
  }
  return out
}
const ring = ([x, y]: Point, rx: number, ry: number): Point[] => Array.from({ length: 65 }, (_, i) => [x + rx * Math.cos((i / 32) * Math.PI), y + ry * Math.sin((i / 32) * Math.PI)])

/** 角色畫的圖：一行一筆，line／curve／circle，可以在前面寫顏色。看不懂的行略過。 */
export function readDrawing(text: string): Stroke[] {
  const out: Stroke[] = []
  for (const raw of text.toLowerCase().split('\n')) {
    const kind = /\b(line|curve|circle|oval|dot)\b/.exec(raw)?.[1]
    if (!kind) continue
    const pen = PENS.findIndex((name) => raw.includes(name))
    const nums = (raw.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
    const pts: Point[] = []
    for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]])
    if (!pts.length) continue
    const [x, y, rx = 1, ry = rx] = nums
    const shape = kind === 'circle' || kind === 'oval' ? ring([x, y], Math.abs(rx), Math.abs(ry)) : kind === 'curve' ? smooth(pts) : kind === 'dot' ? [pts[0]] : pts
    out.push({ c: Math.max(0, pen), w: kind === 'dot' ? 3 : 1.6, p: shape.slice(0, MAX_POINTS).flatMap(([a, b]) => [fit(a), fit(b)]) })
    if (out.length === MAX_STROKES) break
  }
  return out
}

/** 畫成圖片送給 AI 看。color：第幾支筆是什麼顏色，由畫面照主題給。 */
export async function toPicture(strokes: Stroke[], color: (pen: number) => string, paper: string, size = 512): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, size, size)
  ctx.scale(size / 100, size / 100)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const s of strokes) {
    ctx.strokeStyle = color(s.c)
    ctx.lineWidth = s.w
    ctx.stroke(new Path2D(pathOf(s)))
  }
  return new Promise((resolve, reject) => { canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no picture'))), 'image/png') })
}
