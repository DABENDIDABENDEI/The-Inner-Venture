// 天氣的存取：快取、重複請求、斷網時用舊的。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ rows: [] as unknown[], settings: new Map<string, unknown>() }))
vi.mock('@/core/storage', () => ({
  newId: () => 'x',
  readSetting: (key: string, fallback: unknown) => structuredClone(db.settings.get(key) ?? fallback),
  writeSetting: (key: string, value: unknown) => { db.settings.set(key, value) },
  collection: () => ({
    list: async () => structuredClone(db.rows),
    update: async (run: (rows: unknown[]) => unknown) => run(db.rows),
  }),
}))
const { default: repo } = await import('../data/live')
const { sampleForecast } = await import('./sample')

const NOW = Date.UTC(2026, 11, 28, 4)
const MIN = 60_000
const taipei = { id: 'c-台北', name: '台北', lat: 25.04, lon: 121.56 }
const tokyo = { id: 'c-东京', name: '東京', lat: 35.68, lon: 139.65 }
const online = () => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(sampleForecast(Date.now()))))
const offline = () => vi.fn<typeof fetch>(async () => { throw new TypeError('offline') })
let ask = online()
const use = (next: typeof ask): void => { ask = next; vi.stubGlobal('fetch', next) }

beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date'] }); db.rows = []; db.settings.clear(); use(online()) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('天氣', () => {
  it('沒選城市就不連線', async () => {
    expect([await repo.place(), await repo.forecast(), await repo.dayLine('2026-12-28')]).toEqual([undefined, undefined, undefined])
    expect(ask).not.toHaveBeenCalled()
  })
  it('半小時內不重問，同時要只問一次，重新整理一定重問', async () => {
    await repo.choose(taipei)
    await Promise.all([repo.forecast(), repo.forecast(), repo.dayLine('2026-12-28')])
    expect(ask).toHaveBeenCalledTimes(1)
    vi.setSystemTime(NOW + 20 * MIN)
    await repo.forecast()
    expect(ask).toHaveBeenCalledTimes(1)
    await repo.forecast(true)
    expect(ask).toHaveBeenCalledTimes(2)
    vi.setSystemTime(NOW + 60 * MIN)
    await repo.forecast()
    expect(ask).toHaveBeenCalledTimes(3)
  })
  it('斷網時先用半天內的，太舊就說連不上；自己按重新整理也要說', async () => {
    await repo.choose(taipei)
    await repo.forecast()
    use(offline())
    vi.setSystemTime(NOW + 5 * 60 * MIN)
    expect((await repo.forecast())?.at).toBe(NOW)
    await expect(repo.forecast(true)).rejects.toThrow('network')
    vi.setSystemTime(NOW + 20 * 60 * MIN)
    await expect(repo.forecast()).rejects.toThrow('network')
  })
  it('換城市不會拿到上一個城市的，換回來用存著的；移除的城市不留', async () => {
    await repo.choose(taipei)
    await repo.forecast()
    await repo.choose(tokyo)
    expect([await repo.saved(), (await repo.forecast())?.id]).toEqual([undefined, tokyo.id])
    await repo.choose(taipei)
    expect([(await repo.forecast())?.id, ask.mock.calls.length]).toEqual([taipei.id, 2])
    expect((await repo.places()).map((p) => p.id)).toEqual([taipei.id, tokyo.id])
    await repo.forget(taipei.id)
    expect((await repo.place())?.id).toBe(tokyo.id)
  })
  it('定位的位置只留最新一個', async () => {
    await repo.choose({ ...taipei, id: 'h1', name: '', here: true })
    await repo.choose({ ...tokyo, id: 'h2', name: '', here: true })
    expect((await repo.places()).map((p) => p.id)).toEqual(['h2'])
  })
  it('沒有那天的資料就不給', async () => {
    await repo.choose(taipei)
    expect(await repo.dayLine('2030-01-01')).toBeUndefined()
    expect((await repo.dayLine('2026-12-28'))?.icon).toBe('rain')
  })
})
