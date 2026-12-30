// 信件：讀角色寫的時間、送達、回信、聊天裡寄、不洩漏還沒拆的內容。
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { on, type AppEvents } from '@/core/events'
import { installFeatures } from '@/core/feature'
import { chat } from '../chat'
import feature from '../index'
import { mailHere, onTheWay, readSaid } from '../logic/link'
import { cardOf, check, lettersRepo, send } from '../logic/post'
import { readWhen } from '@/core/talk'
import { customAt, leftOf, presetAt } from '../logic/when'
import { lookFor, past, readLetter } from '../logic/write'
import type { Letter } from '../types'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>() }))
vi.mock('@/core/identity', async (real) => ({ ...(await real<typeof import('@/core/identity')>()), listCharacters: async () => [{ id: 'c2', name: '小林', seed: 1 }] }))
vi.mock('@/core/storage', async (real) => ({
  ...(await real<typeof import('@/core/storage')>()),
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

const at = (y: number, m: number, d: number, h = 0, min = 0): number => new Date(y, m - 1, d, h, min).getTime()
const NOW = at(2027, 1, 31, 10, 30)
const HOUR = 3_600_000
const ME = { chatId: 'x', characterId: 'c2', charName: '小林', userName: '小猫' }
beforeAll(() => installFeatures([feature]))
beforeEach(async () => { const r = await lettersRepo(); for (const x of await r.list()) await r.remove(x.id) })

describe('送達時間', () => {
  it('常用的：一個月後是下個月同一天，沒有那天就月底', () => {
    expect(presetAt('morning', NOW)).toBe(at(2027, 2, 1, 8))
    expect(presetAt('month', NOW)).toBe(at(2027, 2, 28, 10, 30))
    expect(presetAt('year', NOW)).toBe(at(2028, 1, 31, 10, 30))
  })
  it.each([
    ['2027-02-14 08:30', at(2027, 2, 14, 8, 30)], ['2027年2月14日', at(2027, 2, 14, 8)], ['3天后', at(2027, 2, 3, 10, 30)], ['3 天後', at(2027, 2, 3, 10, 30)],
    ['两小时后', NOW + 2 * HOUR], ['半小时后', NOW + HOUR / 2], ['30 分鐘後', NOW + HOUR / 2], ['一个月后', at(2027, 2, 28, 10, 30)], ['一周以后', at(2027, 2, 7, 10, 30)],
    ['明天早上', at(2027, 2, 1, 8)], ['明晚', at(2027, 2, 1, 21)], ['后天 19:20', at(2027, 2, 2, 19, 20)], ['今晚', at(2027, 1, 31, 21)],
    ['2027-01-01 08:00', undefined], ['今天 08:00', undefined], ['生日那天', undefined], ['99年后', undefined],
  ])('讀「%s」', (said, want) => expect(readWhen(said, NOW)).toBe(want))
  it('自己選的：過去的、十年以後的不行', () => {
    expect(customAt('2027-02-14', '09:00', NOW)).toBe(at(2027, 2, 14, 9))
    expect(customAt('2027-01-30', '09:00', NOW)).toBeUndefined()
    expect(customAt('2047-01-30', '09:00', NOW)).toBeUndefined()
    expect(customAt('', '09:00', NOW)).toBeUndefined()
  })
  it('還有多久', () => {
    expect([10_000, 90_000, 5 * HOUR, 50 * HOUR].map((ms) => Object.values(leftOf(NOW + ms, NOW)))).toEqual([['soon', 0], ['minutes', 2], ['hours', 5], ['days', 2]])
  })
})

describe('讀他寫的信', () => {
  it('沒選或亂選的用他固定的那種；回信最久三天', () => {
    const look = lookFor('c2')
    expect(readLetter(JSON.stringify({ title: '给你', body: 'a\n\n\n\nb', paper: 'grid', envelope: 'nope', stamp: 'cat', hours: 999, say: '到了吗' }), 'c2')).toEqual({ title: '给你', body: 'a\n\nb', say: '到了吗', sheet: { paper: 'grid', tape: 'none' }, envelope: look.envelope, stamp: 'cat', hours: 72 })
    expect(readLetter('{"title":"x"}', 'c2')).toBeUndefined()
  })
  it('聊天裡的：第一行是時間和標題；沒寫就整段都是信', () => {
    expect(readSaid('3天后｜《生日》\n小猫：\n生日快乐')).toEqual({ when: '3天后', title: '生日', body: '小猫：\n生日快乐' })
    expect(readSaid('小猫：\n生日快乐')).toEqual({ body: '小猫：\n生日快乐' })
  })
})

describe('寄信', () => {
  const draft = { to: 'c2', title: '你好', body: '最近好吗', ...lookFor('me') }
  it('寫給他的：到時間才送達，送達後排好回信；只送一次', async () => {
    const x = await send(draft, Date.now() + HOUR)
    await check()
    expect((await (await lettersRepo()).get(x.id))?.delivered).toBeUndefined()
    await Promise.all([check(Date.now() + 2 * HOUR), check(Date.now() + 2 * HOUR)])
    const got = await (await lettersRepo()).get(x.id)
    expect(got).toMatchObject({ delivered: true })
    expect(got!.replyAt).toBeGreaterThan(Date.now())
  })
  it('他寄來的：送到時在聊天裡說，卡片不寫內容給你看；寫給自己的用通知', async () => {
    const told = vi.fn<(e: AppEvents['companion:tell']) => void>()
    const note = vi.fn<(e: AppEvents['notice:new']) => void>()
    const offs = [on('companion:tell', told), on('notice:new', note)]
    await mailHere({ when: '1小时后', title: '秘密', body: '内容' }, ME)
    await send({ ...draft, to: 'me' }, Date.now() + HOUR)
    await check(Date.now() + 2 * HOUR)
    offs.forEach((off) => off())
    expect(told).toHaveBeenCalledOnce()
    expect(told.mock.calls[0][0].share).toMatchObject({ title: '秘密', link: { screen: 'letter' } })
    expect(told.mock.calls[0][0].share!.note).not.toContain('内容')
    expect(note).toHaveBeenCalledOnce()
  })
  it('一樣的信不會寄第二次；他知道哪些還在路上', async () => {
    expect(await onTheWay('c2', '小猫')).toContain('没有还在路上')
    expect(await mailHere({ when: '3天后', title: '生日', body: '快乐' }, ME)).toMatchObject({ from: 'c2', to: 'me' })
    expect(await mailHere({ when: '4天后', title: '生日', body: '换句话说' }, ME)).toBeUndefined()
    expect(await onTheWay('c2', '小猫')).toContain('《生日》')
  })
})

it('他記得寫過的信和收到的信；你寄的還在路上時他不知道', async () => {
  const know = chat.knows![0]
  const x = await send({ to: 'c2', title: '给你', body: '悄悄话', ...lookFor('me') }, Date.now() + HOUR)
  expect(await know.build(ME)).toBe('')
  await (await lettersRepo()).update(x.id, { delivered: true })
  expect(await know.build(ME)).toContain('悄悄话')
  expect(past(await (await lettersRepo()).list(), 'c1', '小猫')).toBe('')
})
it('沒標題的信，卡片寫無標題', () => {
  expect(cardOf({ id: 'a', from: 'me', to: 'c2', title: '', body: 'x', writtenAt: 0, arriveAt: 0, ...lookFor('me') } as Letter, '', true).title).toBe('无标题')
})
