// 倒數用的純函式：時間格式、進度環長度、刻度。
export function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** 圓環剩下的 dashoffset：剩越少，畫出來的弧越短。 */
export function ringOffset(left: number, total: number, circumference: number): number {
  if (total <= 0) return circumference
  const ratio = Math.min(1, Math.max(0, left / total))
  return circumference * (1 - ratio)
}

export interface Tick { angle: number; long: boolean }

export function buildTicks(count = 60): Tick[] {
  return Array.from({ length: count }, (_, i) => ({ angle: (360 / count) * i, long: i % 5 === 0 }))
}

export function formatTogether(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}
