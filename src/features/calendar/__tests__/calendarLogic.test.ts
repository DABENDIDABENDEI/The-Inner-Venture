import { describe, it, expect } from 'vitest'
import { dateKey } from '../logic/dates'
import { buildMonthCells, shiftMonth } from '../logic/monthCells'
import { stripPositions } from '../logic/strip'

describe('日曆格子', () => {
  it('2026 年 12 月 1 日是週二，前面補 2 個空格', () => {
    const days = Array.from({ length: 31 }, (_, i) => ({ day: i + 1, phase: 'none' as const, tasks: [] }))
    const cells = buildMonthCells(2026, 12, days, new Date(2026, 11, 13))
    expect(cells.filter((c) => c.kind === 'blank')).toHaveLength(2)
    const today = cells.find((c) => c.kind === 'day' && c.isToday)
    expect(today && today.kind === 'day' && today.record.day).toBe(13)
  })

  it('跨年換月', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 })
    expect(dateKey(2026, 3, 5)).toBe('2026-03-05')
  })

  it('經期膠囊的位置：記錄和預測連在一起', () => {
    expect(stripPositions(['none', 'period', 'period', 'predict', 'none', 'predict'])).toEqual([null, 'start', 'mid', 'end', null, 'single'])
  })
})
