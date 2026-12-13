import { describe, expect, it } from 'vitest'
import { isComplete, pressKey } from '../logic/passcode'

describe('his-phone passcode', () => {
  it('只收數字，最多四位', () => {
    let c = ''
    for (const k of ['1', 'a', '2', '3', '4', '5']) c = pressKey(c, k)
    expect(c).toBe('1234')
    expect(isComplete(c)).toBe(true)
  })
  it('刪除一位，空的時候刪除不會壞', () => {
    expect(pressKey('12', 'del')).toBe('1')
    expect(pressKey('', 'del')).toBe('')
    expect(isComplete('1')).toBe(false)
  })
})
