import { describe, expect, it } from 'vitest'
import { isCorrect, normalize, revealSlots } from '../logic/guess'

describe('猜詞', () => {
  it('忽略空白、標點、全形和大小寫', () => {
    expect(normalize(' 月　亮！')).toBe('月亮')
    expect(isCorrect('Ｍｏｏｎ', 'moon')).toBe(true)
    expect(isCorrect('月亮', '月亮')).toBe(true)
    expect(isCorrect('太阳', '月亮')).toBe(false)
    expect(isCorrect('', '')).toBe(false)
  })
  it('猜對的位置會亮出來', () => {
    expect(revealSlots('月饼', '月亮')).toEqual(['月', null])
    expect(revealSlots('', '水母')).toEqual([null, null])
  })
})
