// 角色幫你換城市：換得到，已經是那裡就不動。
import { beforeEach, expect, it, vi } from 'vitest'
import type { Place } from '../types'

const taichung: Place = { id: 'c-台中', name: '台中', lat: 24.16, lon: 120.65 }
const jiaoxi: Place = { id: 'g1', name: '礁溪', lat: 24.8, lon: 121.7 }
const repo = vi.hoisted(() => ({ now: undefined as Place | undefined, place: vi.fn(), choose: vi.fn(), nearby: vi.fn(), search: vi.fn() }))
vi.mock('@/core/feature', () => ({ loadRepo: async () => repo }))
const { chat } = await import('../chat')
const ctx = { chatId: 'a', charName: '他', userName: '我' }
const [{ run, state }] = chat.actions!

beforeEach(() => {
  vi.resetAllMocks()
  repo.now = undefined
  repo.place.mockImplementation(async () => repo.now)
  repo.choose.mockImplementation(async (p: Place) => { repo.now = p })
  repo.nearby.mockImplementation(async (q: string) => (q.startsWith('台中') ? [taichung] : []))
  repo.search.mockImplementation(async (q: string) => (q === '礁溪' ? [jiaoxi] : []))
})

it('先看內建的，沒有才上網找；一樣的、找不到的不動', async () => {
  expect(await run('台中市。', ctx)).toBe('台中')
  expect(repo.search).not.toHaveBeenCalled()
  expect(await run('台中', ctx)).toBe(false)
  expect(await run('礁溪', ctx)).toBe('礁溪')
  expect(await run('哪裡都不是', ctx)).toBe(false)
  expect(repo.choose).toHaveBeenCalledTimes(2)
})
it('用定位的時候，不把位置說出去', async () => {
  repo.now = { ...taichung, name: '', here: true }
  expect(await state!(ctx)).not.toMatch(/24|120/)
})
