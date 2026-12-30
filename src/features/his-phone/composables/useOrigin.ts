// 內頁怎麼進來的：從圖示點進去是從那個位置放大；點一筆是從右邊推進來；返回時不用動畫。
import { ref } from 'vue'

export type Entrance = 'zoom' | 'push' | 'none'
export const origin = ref('50% 88%')
let next: Entrance = 'none'
export function openFrom(e: MouseEvent): void {
  const el = (e.currentTarget as HTMLElement).querySelector('.tile') ?? e.currentTarget as HTMLElement
  const device = el.closest('[data-part=his-screen]')
  if (!device) return
  const [a, b] = [el.getBoundingClientRect(), device.getBoundingClientRect()]
  origin.value = `${((a.left + a.width / 2 - b.left) / b.width) * 100}% ${((a.top + a.height / 2 - b.top) / b.height) * 100}%`
  next = 'zoom'
}
export const pushIn = (): void => { next = 'push' }
export function takeEntrance(): Entrance {
  const now = next
  next = 'none'
  return now
}
