import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ update: undefined as boolean | undefined }))
vi.mock('../help/version', () => ({ hasUpdate: async () => state.update }))
const reload = vi.fn()
vi.stubGlobal('location', { hash: '#/settings', reload })
const { persist, reloadOnce, tryAgain } = await import('../router/recover')

describe('畫面載入失敗', () => {
  beforeEach(() => { reload.mockClear(); sessionStorage.clear(); state.update = false })

  it('斷了一下，等一會兒再試就好', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('ok')
    await expect(persist(load, [0, 0])).resolves.toBe('ok')
    expect(reload).not.toHaveBeenCalled()
  })

  it('一直不行就丟錯，讓畫面顯示「重試」', async () => {
    const load = vi.fn().mockRejectedValue(new Error('offline'))
    await expect(persist(load, [0, 0])).rejects.toThrow('offline')
    expect(load).toHaveBeenCalledTimes(3)
  })

  it('網站有新版時直接重新整理，而且短時間內只做一次', async () => {
    state.update = true
    void persist(vi.fn().mockRejectedValue(new Error('404')), [0])
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
    expect(reloadOnce()).toBe(false)
    expect(reloadOnce(Date.now() + 60_000)).toBe(true)
  })

  it('連不到網站時按「重試」不會重新整理', async () => {
    state.update = undefined
    await expect(tryAgain()).resolves.toBe(false)
    expect(reload).not.toHaveBeenCalled()
    state.update = false
    await expect(tryAgain()).resolves.toBe(true)
  })
})
