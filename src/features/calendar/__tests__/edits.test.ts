// 角色幫你更新日曆：改得到，而且一樣的不會再改一次。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), settings: new Map<string, unknown>(), n: 0 }))
vi.mock('@/core/storage', () => ({
  newId: () => `t${db.n++}`,
  readSetting: (key: string, fallback: unknown) => db.settings.get(key) ?? fallback,
  writeSetting: (key: string, value: unknown) => { db.settings.set(key, value) },
  collection: (key: string, seed: unknown[]) => ({
    list: async () => structuredClone(db.tables.get(key) ?? seed),
    update: async (run: (rows: unknown[]) => unknown) => {
      const rows = structuredClone(db.tables.get(key) ?? seed)
      const out = run(rows)
      db.tables.set(key, rows)
      return out
    },
  }),
}))
vi.mock('@/core/identity', () => ({ SAMPLE_CHARACTER: 'c1', getMe: async () => ({ name: 'me', seed: 1 }), companionFor: async () => undefined }))
vi.mock('@/core/i18n', async () => {
  const text = (await import('../locales/zh-CN.json')).default as Record<string, unknown>
  const t = (key: string, args: Record<string, unknown> = {}): string =>
    String(key.split('.').slice(1).reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], text)).replace(/{(\w+)}/g, (_, k: string) => String(args[k]))
  const joined = (parts: string[], by = 'list'): string => parts.filter(Boolean).join(by === 'comma' ? '，' : '、')
  return { i18n: { global: { t } }, everyWay: (key: string) => [t(key)], joined, aside: (text?: string) => (text ? `（${text}）` : '') }
})
vi.setSystemTime(new Date(2026, 11, 28, 10))
const { default: repo } = await import('../data/mock')
const { editCycle, editMood, editPlans } = await import('../logic/edits')

const plans = (text: string): Promise<string[]> => editPlans(repo, text, '他')
const on = async (date: string) => (await repo.getDayPlan('me', date)).tasks
beforeEach(() => { db.tables.clear(); db.settings.clear() })

describe('計劃', () => {
  it('新增一次；再寫一樣的、多寫幾個字的都不會多一件', async () => {
    expect(await plans('2027-01-03 19:30 看电影')).toEqual(['新增 1/3 19:30 看电影'])
    expect(await plans('2027-01-03 19:30 看电影')).toEqual([])
    expect(await plans('2027-01-03 19:30 一起看电影。')).toEqual([])
    expect(await plans('2027-01-03 看电影')).toEqual([])
    expect(await on('2027-01-03')).toEqual([expect.objectContaining({ name: '看电影', time: '19:30', by: '他' })])
  })
  it('同一天的不同事照樣加；同一件換了時間就改原本的', async () => {
    await plans('2027-01-03 19:30 看电影')
    expect(await plans('2027-01-03 21:30 看电影后散步\n2027-01-03 20:00 看电影')).toEqual(['新增 1/3 21:30 看电影后散步', '改为 1/3 20:00 看电影'])
    expect((await on('2027-01-03')).map((x) => x.time)).toEqual(['20:00', '21:30'])
  })
  it('你自己加的也能改，不會變成角色加的，備註還在', async () => {
    await repo.saveTask('me', { date: '2026-12-30', name: '看牙医', time: '10:00', note: '带健保卡' })
    expect(await plans('改：看牙医 → 2026-12-31 11:00')).toEqual(['改为 12/31 11:00 看牙医'])
    expect(await on('2026-12-31')).toEqual([expect.objectContaining({ name: '看牙医', time: '11:00', note: '带健保卡', by: undefined })])
    expect(await plans('改：看牙医 → 2026-12-31 11:00')).toEqual([])
    expect(await plans('完成：看牙医')).toEqual(['完成 12/31 11:00 看牙医'])
    expect(await plans('完成：看牙医')).toEqual([])
    expect(await plans('取消：看牙医\n取消：没有这件')).toEqual(['取消 12/31 11:00 看牙医'])
    expect(await on('2026-12-31')).toEqual([])
  })
  it('結束時間：補得上，換時間時一樣長，寫過的不會再改', async () => {
    await plans('2027-01-03 19:30 看电影')
    expect(await plans('2027-01-03 19:30-21:00 看电影')).toEqual(['改为 1/3 19:30–21:00 看电影'])
    expect(await plans('2027-01-03 19:30-21:00 看电影\n2027-01-03 19:30 看电影')).toEqual([])
    expect(await plans('改：看电影 → 2027-01-04 20:00')).toEqual(['改为 1/4 20:00–21:30 看电影'])
    expect(await plans('改：看电影 → 2027-01-04 20:00-20:30')).toEqual(['改为 1/4 20:00–20:30 看电影'])
  })
  it('重複的：有寫日期只動那一天，換日期只換那一次', async () => {
    expect(await plans('2026-12-28 09:00 吃药（每天，准时提醒）')).toEqual(['新增 12/28 09:00 吃药（每天）'])
    expect(await plans('2026-12-29 09:00 吃药')).toEqual([])
    expect(await plans('完成：吃药\n完成：吃药')).toEqual(['完成 12/28 09:00 吃药'])
    expect(await plans('取消：2026-12-30 吃药')).toEqual(['取消 12/30 09:00 吃药'])
    expect(await plans('改：2026-12-31 吃药 → 2027-01-01 10:00')).toEqual(['改为 1/1 10:00 吃药'])
    const counts = await Promise.all(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'].map(async (d) => (await on(d)).length))
    expect(counts).toEqual([1, 0, 0, 2])
    expect((await repo.upcoming('2026-12-25', 30)).map((x) => [x.date, x.done])).toEqual([['2026-12-28', true], ['2027-01-01', false]])
  })
})

describe('經期', () => {
  const cycle = (text: string): Promise<string[]> => editCycle(repo, text)
  it('開始、結束；寫第二次、差一天的不會再改', async () => {
    expect(await cycle('开始 2026-12-27')).toEqual(['12/27 开始'])
    expect(await cycle('开始 2026-12-27\n开始 2026-12-28')).toEqual([])
    expect(await cycle('结束 2026-12-28')).toEqual(['12/28 结束'])
    expect(await cycle('结束 2026-12-28')).toEqual([])
    expect((await repo.cycle()).history).toHaveLength(1)
    expect(await cycle('取消 2026-12-27')).toEqual(['取消 12/27 的记录'])
    expect(await cycle('取消 2026-12-27')).toEqual([])
  })
  it('沒開始過就沒有結束；還沒到的日子不記', async () => {
    expect(await cycle('结束 2026-12-28\n开始 2027-01-03\n谢谢你告诉我')).toEqual([])
    expect((await repo.cycle()).history).toEqual([])
  })
  it('症狀加在原本的上面，一樣的不算；不是經期沒有流量', async () => {
    expect(await cycle('开始 2026-12-28\n今天 流量多 痛经明显 腰酸')).toEqual(['12/28 开始', '12/28 流量多，痛经明显，腰酸'])
    expect(await cycle('2026-12-28 腰酸 流量：多')).toEqual([])
    expect(await cycle('疲倦，痛经严重')).toEqual(['12/28 流量多，痛经严重，腰酸、疲倦'])
    expect(await cycle('2026-12-20 流量少')).toEqual([])
    expect(await cycle('2026-12-20 流量少 头痛')).toEqual(['12/20 头痛'])
  })
})

it('心情：記一次，一樣的不再記', async () => {
  expect(await editMood(repo, '开心')).toBe('开心')
  expect(await editMood(repo, '心情：开心')).toBe(false)
  expect(await editMood(repo, '普通')).toBe(false)
  expect((await repo.getDayPlan('me', '2026-12-28')).mood).toBe('happy')
})
