import { describe, expect, it, vi } from 'vitest'

vi.mock('../logic/engine', () => ({ ask: vi.fn(), live: {}, smsRepo: vi.fn(), viewing: { value: '' } }))
const { everyOf, isDue, LIMIT } = await import('../logic/nudge')
const { unseen } = await import('../logic/notices')

const HOUR = 3_600_000
const noon = new Date(2026, 11, 28, 12).getTime()
const night = new Date(2026, 11, 28, 23, 30).getTime()
const row = (extra = {}) => ({ alone: 0, at: noon - 4 * HOUR, last: '嗯', ...extra })

describe('主動發短信', () => {
  it('沒開就不發，開了要超過間隔', () => {
    expect(isDue(row(), noon)).toBe(false)
    expect(isDue(row({ every: 3 }), noon)).toBe(true)
    expect(isDue(row({ every: 8 }), noon)).toBe(false)
  })
  it('剛在對話裡聊過、半夜、連續三次沒回，都不發', () => {
    expect(isDue(row({ every: 3 }), noon, { at: noon - HOUR })).toBe(false)
    expect(isDue(row({ every: 3, at: night - 9 * HOUR }), night)).toBe(false)
    expect(isDue(row({ every: 3, alone: LIMIT }), noon)).toBe(false)
  })
  it('在對話裡被拉黑：沒選過間隔也會發，還沒發成功的那一則不用等', () => {
    const shut = { at: 0, shutAt: noon - 5 * HOUR }
    expect(everyOf({}, shut)).toBe(3)
    expect(isDue(row(), noon, shut)).toBe(true)
    expect(isDue(row({ at: noon - HOUR }), noon, shut)).toBe(false)
    expect(isDue(row({ at: noon }), night, { at: 0, shutAt: night - 1000 })).toBe(true)
  })
  it('自己關掉，或號碼也拉黑了，就不發', () => {
    const shut = { at: 0, shutAt: noon - HOUR }
    expect(isDue(row({ every: 0 }), noon, shut)).toBe(false)
    expect(isDue(row({ blockedAt: noon - HOUR }), noon, shut)).toBe(false)
  })
})

describe('更新通知', () => {
  it('第一次只收最後一則，之後只收新增的', () => {
    expect(unseen(['a', 'b', 'c'], '')).toEqual(['c'])
    expect(unseen(['a', 'b', 'c'], 'a')).toEqual(['b', 'c'])
    expect(unseen(['a', 'b', 'c'], 'c')).toEqual([])
  })
})
