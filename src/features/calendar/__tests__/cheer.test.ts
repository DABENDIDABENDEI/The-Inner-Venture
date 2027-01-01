// 完成計劃後的留言：等一下才說、一次說完、不重複、尊重設定，和存在哪裡。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), settings: new Map<string, unknown>(), asked: [] as [string, string][], reply: '', links: {} as Record<string, boolean>, block: undefined as { until?: number } | undefined }))
vi.mock('@/core/storage', () => {
  let n = 0
  return {
    newId: () => `t${++n}`,
    readSetting: (key: string, fallback: unknown) => db.settings.get(key) ?? fallback,
    writeSetting: (key: string, value: unknown) => { db.settings.set(key, value) },
    collection: (key: string) => ({
      list: async () => structuredClone(db.tables.get(key) ?? []),
      update: async (run: (rows: unknown[]) => unknown) => {
        const rows = structuredClone(db.tables.get(key) ?? [])
        const out = run(rows)
        db.tables.set(key, rows)
        return out
      },
    }),
  }
})
const cards = [{ id: 'c1', name: '阿澄', seed: 1 }, { id: 'c2', name: '小林', seed: 2 }, { id: 'c3', name: '暹罗', seed: 3 }]
vi.mock('@/core/identity', () => ({
  SAMPLE_CHARACTER: 'sample', getMe: async () => ({ name: '我', seed: 4 }), meFor: async () => ({ name: '我' }), callMe: () => '我',
  companionFor: async () => cards[0], listCharacters: async () => cards, listPeople: async () => cards.map((c, i) => ({ ...c, talkedAt: i < 2 ? 10 - i : undefined })),
}))
vi.mock('@/core/ai', () => ({ aiReady: { value: true } }))
vi.mock('@/core/prompt', () => ({ speakAs: async (id: string, task: string) => { db.asked.push([id, task]); return db.reply } }))
vi.mock('@/core/wording', () => ({ wording: (key: string, args: Record<string, unknown>) => `${key} ${JSON.stringify(args)}` }))
vi.mock('@/core/feature', async () => ({
  isUsable: () => true,
  loadRepo: async (id: string) => (id === 'chat' ? { latestWith: async () => ({ contact: { links: db.links, block: db.block } }) } : (await import('../data/mock')).default),
}))
vi.useFakeTimers()
vi.setSystemTime(new Date(2026, 11, 28, 10))
const { default: repo } = await import('../data/mock')
const { answerRemark, inviteRemark, onDone, readLines, setCheerMany } = await import('../logic/cheer')
const TODAY = '2026-12-28'
const add = async (name: string, more = {}): Promise<string> => {
  await repo.saveTask('me', { date: TODAY, name, ...more })
  return (await repo.getDayPlan('me', TODAY)).tasks.find((k) => k.name === name)!.id
}
const finish = async (id: string, date = TODAY): Promise<void> => { await repo.toggleTask(id, date); onDone({ id, date }, told) }
const told = vi.fn()
const talk = async (date = TODAY) => (await repo.getDayPlan('me', date)).remarks.map((r) => `${r.name}：${r.text}`)
const wait = (): Promise<unknown> => vi.advanceTimersByTimeAsync(5000)
beforeEach(() => { db.tables.clear(); db.settings.clear(); Object.assign(db, { asked: [], reply: '辛苦了。', links: {}, block: undefined }); told.mockClear() })

describe('完成後的留言', () => {
  it('一位角色留一句，同一件不會再留', async () => {
    const id = await add('画画', { time: '14:00', end: '17:00' })
    await finish(id)
    expect(db.asked).toHaveLength(0)
    await wait()
    expect(await talk()).toEqual(['阿澄：辛苦了。'])
    expect(db.asked[0][1]).toContain('14:00–17:00 画画')
    expect(told).toHaveBeenCalledOnce()
    await repo.toggleTask(id, TODAY)
    await finish(id)
    await wait()
    expect(db.asked).toHaveLength(1)
  })
  it('幾件一起做完只問一次；按錯取消的不算', async () => {
    const ids = [await add('一'), await add('二'), await add('三')]
    for (const id of ids) await finish(id)
    await repo.toggleTask(ids[2], TODAY)
    db.reply = '1. 好\n2、棒'
    await wait()
    expect(db.asked).toHaveLength(1)
    expect(await talk()).toEqual(['阿澄：好', '阿澄：棒'])
  })
  it('三位：陪你的先，再照最近聊天；沒聊過的不來', async () => {
    setCheerMany(3)
    await finish(await add('一'))
    await wait()
    expect(db.asked.map(([who]) => who)).toEqual(['c1', 'c2'])
  })
  it('約你做的那位先來', async () => {
    await finish(await add('看电影', { by: '小林' }))
    await wait()
    expect(await talk()).toEqual(['小林：辛苦了。'])
  })
  it('關掉、被拉黑、不讓他知道計劃、太久以前的，都不留', async () => {
    const id = await add('一')
    setCheerMany(0); await finish(id); await wait()
    setCheerMany(1); db.links = { 'calendar/tasks': false }; onDone({ id, date: TODAY }, told); await wait()
    db.links = {}; db.block = {}; onDone({ id, date: TODAY }, told); await wait()
    db.block = undefined
    await repo.saveTask('me', { date: '2026-12-01', name: '舊的' })
    await finish((await repo.getDayPlan('me', '2026-12-01')).tasks[0].id, '2026-12-01'); await wait()
    expect(db.asked).toHaveLength(0)
  })
  it('你回了他就接著說；指定回誰就由誰說；打開看過就不算新的', async () => {
    const id = await add('一')
    await finish(id); await wait()
    await inviteRemark({ id, date: TODAY }, 'c2')
    const first = (await repo.getDayPlan('me', TODAY)).remarks[0]
    await answerRemark({ id, date: TODAY }, '谢谢', first)
    expect(db.asked.map(([who]) => who)).toEqual(['c1', 'c2', 'c1'])
    expect(await talk()).toEqual(['阿澄：辛苦了。', '小林：辛苦了。', '我：谢谢', '阿澄：辛苦了。'])
    await repo.readRemarks(id, TODAY)
    expect((await repo.getDayPlan('me', TODAY)).remarks.some((r) => r.fresh)).toBe(false)
  })
  it('重複的計劃每天分開；刪掉計劃，留言也一起刪掉', async () => {
    const id = await add('吃药', { repeat: 'day', date: '2026-12-27' })
    await finish(id, '2026-12-27'); await wait()
    expect(await talk('2026-12-27')).toHaveLength(1)
    expect(await talk()).toEqual([])
    await finish(id); await wait()
    await repo.removeTask(id, TODAY)
    expect(await talk()).toEqual([])
    expect(await talk('2026-12-27')).toHaveLength(1)
    await repo.removeTask(id)
    expect(await talk('2026-12-27')).toEqual([])
  })
})
describe('讀角色寫的', () => {
  it('照編號對上；沒寫編號照順序；只有一件就整段', () => {
    expect(readLines('2. 乙\n1. 甲', 2)).toEqual(['甲', '乙'])
    expect(readLines('甲\n\n乙\n丙', 2)).toEqual(['甲', '乙'])
    expect(readLines('1. 甲\n再来一句', 1)).toEqual(['甲 再来一句'])
  })
})
