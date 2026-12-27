import { describe, expect, it } from 'vitest'
import { dayCount, fromInput, nextMark, toInput } from '../logic/days'

const at = (d: number, h = 12): number => new Date(2026, 11, d, h).getTime()

describe('陪伴第幾天', () => {
  it('開始那天是第 1 天，過半夜就多一天', () => {
    expect(dayCount(at(20, 23), at(20, 23))).toBe(1)
    expect(dayCount(at(20, 23), at(21, 0))).toBe(2)
    expect(dayCount(at(1), at(31))).toBe(31)
  })
  it('下一個紀念日', () => {
    expect(nextMark(1)).toEqual({ day: 52, left: 51 })
    expect(nextMark(52)).toEqual({ day: 52, left: 0 })
    expect(nextMark(53)).toEqual({ day: 100, left: 47 })
    expect(nextMark(100)).toEqual({ day: 100, left: 0 })
    expect(nextMark(501)).toEqual({ day: 520, left: 19 })
    expect(nextMark(1301)).toEqual({ day: 1314, left: 13 })
    expect(nextMark(1315)).toEqual({ day: 1400, left: 85 })
  })
  it('日期來回不變，沒填完、不存在、還沒到的不收', () => {
    expect(toInput(fromInput('2026-12-05', at(27))!)).toBe('2026-12-05')
    for (const text of ['', '2026-12', '2026-02-30', '2026-12-28']) expect(fromInput(text, at(27))).toBeUndefined()
  })
})
