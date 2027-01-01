import { describe, expect, it, vi } from 'vitest'
import { loadedScreen, loadScreen } from '../router/loadedScreens'
import { warm } from '../composables/useWarmScreens'

const screen = { render: () => null }

describe('App 畫面先載好', () => {
  it('載好以前拿不到，載好以後直接拿，而且只載一次', async () => {
    const load = vi.fn(async () => ({ default: screen }))
    expect(loadedScreen(load)).toBeUndefined()
    await loadScreen(load)
    await loadScreen(load)
    expect(loadedScreen(load)).toBe(screen)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('載入失敗不記住，下次還能再試', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ default: screen })
    await expect(loadScreen(load)).rejects.toThrow('offline')
    expect(loadedScreen(load)).toBeUndefined()
    await loadScreen(load)
    expect(loadedScreen(load)).toBe(screen)
  })

  it('趁空檔一個一個載；偶爾失敗就跳過，連續失敗兩次才停，不丟錯', async () => {
    const order: string[] = []
    const ok = (name: string) => async () => { order.push(name) }
    const bad = async () => { throw new Error('offline') }
    await expect(warm([ok('a'), bad, ok('b'), bad, bad, ok('c')])).resolves.toBeUndefined()
    expect(order).toEqual(['a', 'b'])
  })
})
