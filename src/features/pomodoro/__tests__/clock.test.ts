import { describe, it, expect } from 'vitest'
import { mmss, ringOffset, buildTicks, formatTogether } from '../logic/clock'

describe('番茄鐘時間', () => {
  it('格式化', () => {
    expect(mmss(1498)).toBe('24:58')
    expect(mmss(-3)).toBe('00:00')
    expect(formatTogether(134)).toBe('2h 14m')
    expect(formatTogether(40)).toBe('40m')
  })
  it('進度環', () => {
    expect(ringOffset(1500, 1500, 100)).toBe(0)
    expect(ringOffset(750, 1500, 100)).toBe(50)
    expect(ringOffset(0, 1500, 100)).toBe(100)
  })
  it('刻度每 5 格一長', () => {
    const ticks = buildTicks()
    expect(ticks).toHaveLength(60)
    expect(ticks.filter((t) => t.long)).toHaveLength(12)
  })
})
