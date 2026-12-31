// 轉帳單的單號。
import type { Deal } from '../types'

const two = (n: number): string => String(n).padStart(2, '0')
/** 日期加四碼，同一筆每次都一樣。 */
export function slipNo({ id, at }: Pick<Deal, 'id' | 'at'>): string {
  const d = new Date(at)
  const tail = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 10_000, 7)
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())} ${String(tail).padStart(4, '0')}`
}
