// 鎖屏密碼：不存密碼本身、輸錯幾次要等多久、按鍵只收數字；鎖屏的狀態存得住。
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isRight, makeCode, missed, pressKey, RESET_WAIT, waitAfter } from '../lock/passcode'

describe('密碼', () => {
  it('同一個密碼每次存的都不同，也看不出原本是什麼', async () => {
    const [a, b] = [await makeCode('2580', ' 中间 '), await makeCode('2580')]
    expect(a.hash).not.toBe(b.hash)
    expect(JSON.stringify(a)).not.toContain('2580')
    expect(a).toMatchObject({ length: 4, hint: '中间' })
    expect(b).not.toHaveProperty('hint')
    expect(await isRight('2580', a)).toBe(true)
    expect(await isRight('2581', a)).toBe(false)
  })
  it('沒有 https 時也能用', async () => {
    vi.stubGlobal('crypto', { getRandomValues: (x: Uint8Array) => x.fill(7) })
    const saved = await makeCode('123456')
    expect(saved.hash.startsWith('s:')).toBe(true)
    expect(await isRight('123456', saved)).toBe(true)
    expect(await isRight('123455', saved)).toBe(false)
    vi.unstubAllGlobals()
  })
  it('前四次輸錯不用等，之後越來越久', () => {
    expect(missed({ n: 0, until: 0 }, 1000)).toEqual({ n: 1, until: 0 })
    expect(missed({ n: 4, until: 0 }, 1000)).toEqual({ n: 5, until: 31_000 })
    expect([4, 5, 6, 7, 8, 30].map((n) => waitAfter(n) / 60_000)).toEqual([0, 0.5, 1, 5, 15, 15])
  })
  it('只收數字，滿了就不再加', () => {
    expect(pressKey('12', '3', 4)).toBe('123')
    expect(pressKey('1234', '5', 4)).toBe('1234')
    expect(pressKey('1234', 'del', 4)).toBe('123')
    expect(pressKey('1', 'a', 4)).toBe('1')
  })
})
describe('鎖屏', () => {
  beforeEach(() => { localStorage.clear(); vi.resetModules(); vi.useFakeTimers({ now: new Date(2027, 0, 5) }) })
  it('輸對了就取消移除申請；沒開鎖屏就沒有密碼', async () => {
    const lock = await import('../composables/useLock')
    await lock.setCode('2580')
    expect(lock.passcode.value?.length).toBe(4)
    lock.askReset(true)
    expect(lock.resetAt.value).toBe(Date.now() + RESET_WAIT)
    expect(await lock.tryCode('0000')).toBe(false)
    expect(lock.tries.value.n).toBe(1)
    expect(await lock.tryCode('2580')).toBe(true)
    expect([lock.tries.value.n, lock.resetAt.value]).toEqual([0, 0])
    lock.setLockEnabled(false)
    expect(lock.passcode.value).toBeUndefined()
    vi.useRealTimers()
  })
  it('離開超過設定的時間才重新鎖上；「立即」一離開就鎖', async () => {
    const lock = await import('../composables/useLock')
    const hide = (on: boolean): void => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }
    lock.unlock()
    hide(true); vi.advanceTimersByTime(4 * 60_000); hide(false)
    expect(lock.locked.value).toBe(false)
    hide(true); vi.advanceTimersByTime(6 * 60_000); hide(false)
    expect(lock.locked.value).toBe(true)
    lock.unlock(); lock.setLockOptions({ after: 'now' })
    hide(true)
    expect(lock.locked.value).toBe(true)
    hide(false)
    vi.useRealTimers()
  })
})
