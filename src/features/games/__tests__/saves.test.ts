// 存檔：沒玩完的留著，超過上限拿掉最舊的；下完的只剩戰績；換存檔、刪存檔。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), n: 0 }))
vi.mock('@/core/storage', () => ({
  newId: () => `g${db.n++}`,
  readSetting: (_: string, fallback: unknown) => fallback,
  writeSetting: () => undefined,
  collection: (key: string) => ({
    list: async () => structuredClone(db.tables.get(key) ?? []),
    update: async (run: (rows: unknown[]) => unknown) => {
      const rows = structuredClone(db.tables.get(key) ?? [])
      const out = run(rows)
      db.tables.set(key, rows)
      return out
    },
  }),
}))
vi.mock('@/core/feature', async (load) => ({ ...(await load<object>()), isUsable: () => true, loadRepo: async () => (await import('../data/mock')).default }))
const { on } = await import('@/core/events')
const { default: repo } = await import('../data/mock')
const { SAVES } = await import('../data/repo')
const { remind } = await import('../logic/background')

const board = (name = '他') => repo.begin({ game: 'gomoku', characterId: 'c1', name, level: 'easy', brain: 'local', mine: 1, speak: false })
const moved = async (n: number) => {
  const m = await board(`第${n}局`)
  vi.setSystemTime(Date.now() + 1000)
  await repo.save(m.id, (x) => { x.moves.push({ to: n }); x.at = Date.now() })
  return m.id
}
beforeEach(() => { db.tables.clear(); vi.setSystemTime(new Date(2026, 11, 28)) })

describe('存檔', () => {
  it('開新的一局時，下過的留著，一步都沒下的拿掉', async () => {
    const a = await moved(1)
    await board()
    await board()
    expect((await repo.matches()).map((m) => m.moves.length).sort()).toEqual([0, 1])
    expect((await repo.matches()).some((m) => m.id === a)).toBe(true)
  })
  it('超過上限時拿掉最久沒動的；下完的不算存檔，只留戰績', async () => {
    const done = await moved(0)
    await repo.save(done, (m) => { m.end = { winner: 1, why: 'five' } })
    for (let i = 1; i <= SAVES + 3; i++) await moved(i)
    const all = await repo.matches()
    expect(all.filter((m) => !m.end).map((m) => m.name)).toEqual(Array.from({ length: SAVES }, (_, i) => `第${SAVES + 3 - i}局`))
    expect(all.find((m) => m.id === done)).toMatchObject({ moves: [], end: { winner: 1 } })
  })
  it('換成舊的存檔就變成最近的一局；刪掉就沒有了；其他遊戲也一樣', async () => {
    const a = await moved(1)
    const b = await moved(2)
    vi.setSystemTime(Date.now() + 1000)
    await repo.pick(a)
    expect((await repo.matchOf('gomoku'))?.id).toBe(a)
    await repo.drop(a)
    expect((await repo.matchOf('gomoku'))?.id).toBe(b)
    const r = await repo.open({ game: 'twenty', characterId: 'c1', name: '他', host: 'me', source: 'local' })
    await repo.keep(r.id, (x) => { x.used = 3 })
    vi.setSystemTime(Date.now() + 1000)
    await repo.open({ game: 'twenty', characterId: 'c1', name: '他', host: 'me', source: 'local' })
    expect((await repo.rounds()).map((x) => x.used)).toEqual([0, 3])
    vi.setSystemTime(Date.now() + 1000)
    await repo.pick(r.id)
    expect((await repo.roundOf('twenty'))?.used).toBe(3)
  })
})
it('提醒只看每種棋最近的那個存檔', async () => {
  const notices: string[] = []
  const off = on('notice:new', (e) => { notices.push(e.text) })
  for (const n of [1, 2]) { const id = await moved(n); await repo.save(id, (m) => { m.moves.push({ to: 90 + n }) }) }
  vi.setSystemTime(Date.now() + 2 * 86_400_000)
  await remind()
  await remind()
  off()
  expect(notices).toHaveLength(1)
  expect((await repo.matches()).map((m) => !!m.reminded)).toEqual([true, false])
})
