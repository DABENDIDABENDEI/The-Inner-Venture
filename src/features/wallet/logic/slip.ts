// 轉帳單：單號、印章上的字、紙上的防偽花紋。
import type { Deal } from '../types'

const two = (n: number): string => String(n).padStart(2, '0')
/** 單號：日期加四碼，同一筆每次都一樣。 */
export function slipNo({ id, at }: Pick<Deal, 'id' | 'at'>): string {
  const d = new Date(at)
  const tail = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 10_000, 7)
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())} ${String(tail).padStart(4, '0')}`
}
/** 印章寫什麼。請人代付的，自己看到的是對方付了沒有。 */
export const stampOf = ({ state, ask }: Pick<Deal, 'state' | 'ask'>): string => `wallet.slip.${ask ? 'ask' : 'stamp'}.${state ?? 'open'}`

/** 花瓣形的一圈（中心 50,50）。同一條轉幾個角度疊起來，就是紙鈔上的花紋。 */
function lobes(radius: number, deep: number, n: number, points = 144): string {
  return `${Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2
    const far = radius + deep * Math.cos(n * a)
    return `${i ? 'L' : 'M'}${(50 + far * Math.cos(a)).toFixed(1)} ${(50 + far * Math.sin(a)).toFixed(1)}`
  }).join('')}Z`
}
export const ROSETTE = [lobes(38, 10, 8), lobes(20, 9, 8)]
/** 每一圈轉幾次、每次幾度。 */
export const TURNS = Array.from({ length: 6 }, (_, i) => i * 7.5)
