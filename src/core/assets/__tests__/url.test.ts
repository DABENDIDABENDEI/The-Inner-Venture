import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const readImage = vi.hoisted(() => vi.fn())
vi.mock('@/core/storage', () => ({ readImage, stageImage: vi.fn() }))
const { useAssetUrl } = await import('../url')

const flush = async (): Promise<void> => { for (let i = 0; i < 6; i++) await nextTick() }
const revoke = vi.fn()

describe('圖片網址', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    readImage.mockReset().mockResolvedValue(new Blob(['x']))
    revoke.mockReset()
    let n = 0
    Object.assign(URL, { createObjectURL: () => `blob:${n++}`, revokeObjectURL: revoke })
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  })
  afterEach(() => { vi.useRealTimers() })

  it('同一張圖只讀一次；都不用了才放掉', async () => {
    const [a, b] = [effectScope(), effectScope()]
    const first = a.run(() => useAssetUrl(() => 'one'))!
    const second = b.run(() => useAssetUrl(() => 'one'))!
    await flush()
    expect(readImage).toHaveBeenCalledTimes(1)
    expect(first.value).toBe('blob:0')
    expect(second.value).toBe('blob:0')
    a.stop()
    vi.advanceTimersByTime(60_000)
    await flush()
    expect(revoke).not.toHaveBeenCalled()
    b.stop()
    vi.advanceTimersByTime(60_000)
    await flush()
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:0')
  })
  it('剛放下又用到，馬上就有', async () => {
    const a = effectScope()
    a.run(() => useAssetUrl(() => 'two'))
    await flush()
    a.stop()
    const again = effectScope().run(() => useAssetUrl(() => 'two'))!
    expect(again.value).toMatch(/^blob:/)
    vi.advanceTimersByTime(60_000)
    await flush()
    expect(revoke).not.toHaveBeenCalled()
  })
  it('讀不到的不記住，換一張圖時先清空', async () => {
    readImage.mockResolvedValueOnce(undefined)
    const id = ref('three')
    const url = effectScope().run(() => useAssetUrl(() => id.value))!
    await flush()
    expect(url.value).toBe('')
    id.value = 'four'
    await flush()
    expect(url.value).toMatch(/^blob:/)
    id.value = 'three'
    await nextTick()
    expect(url.value).toBe('')
    await flush()
    expect(url.value).toMatch(/^blob:/)
  })
})
