// 日曆的存取：待辦、心情、日記和經期標記，用記憶體裡的表代替資料庫。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), settings: new Map<string, unknown>() }))
vi.mock('@/core/storage', () => ({
  newId: () => `t${Math.random()}`,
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
vi.setSystemTime(new Date(2026, 11, 28, 10))
const { default: repo } = await import('../data/mock')
const { toNum } = await import('../logic/dates')

const phases = async (year: number, month: number): Promise<string[]> => (await repo.getMonth('me', year, month)).days.map((d) => d.phase)
beforeEach(() => { db.tables.clear(); db.settings.clear() })

describe('自己的日曆', () => {
  it('一開始是空的，不推算經期', async () => {
    const { days, cycle } = await repo.getMonth('me', 2026, 12)
    expect(days).toHaveLength(31)
    expect(days.every((d) => !d.mood && !d.note && !d.tasks.length && d.phase === 'none')).toBe(true)
    expect(cycle).toEqual({ kind: 'empty' })
  })
  it('以前記過的心情還在，沒補零的日期也對得上', async () => {
    db.tables.set('calendar_marks', [{ key: 'me/2026-12-5', mood: 'happy' }, { key: 'me/2026-12-5/draw', done: true }, { key: 'me/2026-12-6', period: true }])
    expect(await repo.getDayPlan('me', '2026-12-05')).toMatchObject({ mood: 'happy', tasks: [] })
    expect((await phases(2026, 12))[5]).toBe('period')
  })
  it('心情可以清掉，日記存空白就是刪掉', async () => {
    await repo.setMood('me', '2026-12-28', 'sad')
    await repo.setNote('me', '2026-12-28', ' 下雨 ')
    expect(await repo.getDayPlan('me', '2026-12-28')).toMatchObject({ mood: 'sad', note: '下雨' })
    await repo.setMood('me', '2026-12-28', undefined)
    await repo.setNote('me', '2026-12-28', ' ')
    expect(db.tables.get('calendar_marks')).toEqual([])
  })
})

describe('計劃', () => {
  const names = async (date: string) => (await repo.getDayPlan('me', date)).tasks.map((k) => k.name)
  it('新增、打勾、改到別天、刪除', async () => {
    await repo.saveTask('me', { date: '2026-12-28', name: '買菜' })
    await repo.saveTask('me', { date: '2026-12-28', name: '看牙醫', time: '09:30' })
    expect(await names('2026-12-28')).toEqual(['看牙醫', '買菜'])
    const [first] = (await repo.getDayPlan('me', '2026-12-28')).tasks
    await repo.toggleTask(first.id)
    await repo.saveTask('me', { id: first.id, date: '2027-01-03', name: '看牙醫', time: undefined })
    expect((await repo.getDayPlan('me', '2027-01-03')).tasks[0]).toMatchObject({ id: first.id, done: true, time: undefined })
    await repo.removeTask(first.id)
    expect([await names('2027-01-03'), await names('2026-12-28')]).toEqual([[], ['買菜']])
  })
  it('範例只在範例角色的日曆，別的角色從空的開始', async () => {
    const all = async (id: string) => (await repo.getMonth(id, 2026, 12)).days.flatMap((d) => d.tasks)
    expect((await all('c1')).length).toBeGreaterThan(0)
    expect(await all('c2')).toEqual([])
    await repo.setMood('c1', '2026-12-01', undefined)
    expect((await repo.getDayPlan('c1', '2026-12-01')).mood).toBeUndefined()
  })
})

describe('經期', () => {
  it('標記今天會補滿平均天數，還沒到的算預測；提早結束就取消後面的', async () => {
    expect(await repo.setPeriod('2026-12-28', 'on')).toEqual({ start: toNum('2026-12-28'), end: toNum('2027-01-01') })
    expect((await phases(2026, 12)).slice(26)).toEqual(['none', 'period', 'predict', 'predict', 'predict'])
    expect((await repo.getMonth('me', 2026, 12)).days[27].canEnd).toBe(true)
    await repo.setPeriod('2026-12-28', 'last')
    expect((await repo.getMonth('me', 2026, 12)).days[27].canEnd).toBe(false)
    expect((await phases(2026, 12)).slice(26)).toEqual(['none', 'period', 'none', 'none', 'none'])
    await repo.setPeriod('2026-12-28', 'off')
    expect((await repo.cycle()).status).toEqual({ kind: 'empty' })
  })
  it('記錄、間隔和自己填的天數', async () => {
    await repo.setPeriod('2026-11-01', 'on')
    await repo.setPeriod('2026-12-01', 'on')
    const report = await repo.cycle()
    expect([report.cycle, report.length, report.history.map((r) => r.gap)]).toEqual([30, 5, [30, undefined]])
    await repo.setCycle({ auto: false, cycle: 35, length: 4 })
    expect((await repo.cycle()).status).toMatchObject({ kind: 'next', start: toNum('2027-01-05'), end: toNum('2027-01-08') })
  })
})
