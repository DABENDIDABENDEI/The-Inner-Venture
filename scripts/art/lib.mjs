// 畫美化包圖示的共用工具。每一套各有一個檔案，node scripts/art/<套組>.mjs 就會重新產生 src/shell/packs/art/<套組>/ 裡的 SVG。
// 加新的 App：在每一套的清單補一張同名的圖，再跑一次。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ART = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/shell/packs/art')
/** 同一個種子每次都一樣，重跑不會整套都變。 */
export function dice(seed) {
  let s = [...String(seed)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return { next, by: (n) => (next() - 0.5) * 2 * n, pick: (list) => list[Math.floor(next() * list.length)] }
}
export const r = (n) => String(Math.round(n * 10) / 10)
/** 小數只留一位，檔案小一點。 */
const trim = (text) => text.replace(/-?\d+\.\d+/g, (n) => (Math.abs(Number(n)) < 1 ? String(Math.round(Number(n) * 100) / 100) : r(Number(n)))).replace(/\n\s*/g, '')
export const svg = (body, w = 100, h = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${trim(body)}</svg>\n`
export function save(folder, arts) {
  const dir = path.join(ART, folder)
  fs.mkdirSync(dir, { recursive: true })
  for (const [name, text] of Object.entries(arts)) fs.writeFileSync(path.join(dir, `${name}.svg`), text)
  const sizes = Object.values(arts).map((x) => x.length)
  console.log(`${folder}: ${sizes.length} 張，最大 ${(Math.max(...sizes) / 1024).toFixed(1)} KB，共 ${(sizes.reduce((a, b) => a + b, 0) / 1024).toFixed(0)} KB`)
}
/** 通過這些點的平滑曲線，回傳密密的一串點。closed：頭尾相接。 */
export function smooth(pts, closed = false, step = 8) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  const out = []
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < step; k++) {
      const t = k / step
      out.push([0, 1].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)))
    }
  }
  if (!closed) out.push(pts.at(-1))
  return out
}
export const line = (pts, closed = false) => `M${pts.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}${closed ? 'Z' : ''}`
