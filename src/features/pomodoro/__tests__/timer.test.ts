import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { timer } from '../logic/timer'

describe('倒數', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { timer.reset(0); vi.useRealTimers() })

  it('照時鐘算，中間沒在看也不會慢', () => {
    timer.begin('focus', 1500)
    vi.setSystemTime(Date.now() + 600_000)
    timer.sync()
    expect(timer.left.value).toBe(900)
    expect(timer.running.value).toBe(true)
  })
  it('暫停時不走，繼續時接著走', () => {
    timer.begin('rest', 300)
    vi.setSystemTime(Date.now() + 10_000)
    timer.pause()
    vi.setSystemTime(Date.now() + 100_000)
    timer.sync()
    expect(timer.left.value).toBe(290)
    timer.start()
    vi.setSystemTime(Date.now() + 20_000)
    timer.sync()
    expect(timer.left.value).toBe(270)
  })
  it('到了就停；再按一次從頭開始', () => {
    timer.begin('focus', 60)
    vi.setSystemTime(Date.now() + 90_000)
    timer.sync()
    expect(timer.left.value).toBe(0)
    expect(timer.running.value).toBe(false)
    timer.toggle()
    expect(timer.left.value).toBe(60)
  })
})
