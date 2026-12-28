import { describe, expect, it } from 'vitest'
import { isBlocked, recentBlock } from '../logic/block'

const DAY = 86_400_000
describe('對話裡的拉黑', () => {
  it('解除以後就不是拉黑中', () => {
    expect([isBlocked(), isBlocked({}), isBlocked({ block: { at: 1 } }), isBlocked({ block: { at: 1, until: 2 } })]).toEqual([false, false, true, false])
  })
  it('拉黑多久都記得，解除三天後就不再提', () => {
    const now = 100 * DAY
    expect(recentBlock({ block: { at: 1 } }, now)).toBeTruthy()
    expect(recentBlock({ block: { at: 1, until: now - 2 * DAY } }, now)).toBeTruthy()
    expect(recentBlock({ block: { at: 1, until: now - 4 * DAY } }, now)).toBeUndefined()
  })
})
