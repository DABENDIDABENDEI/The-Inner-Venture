// 交換日記：讀他寫的、交換的流程、聊天裡寫、批註找不找得到原文。
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { on, type AppEvents } from '@/core/events'
import { installFeatures } from '@/core/feature'
import { chat } from '../chat'
import feature from '../index'
import { diaryRepo, dueFor, finish, handOver } from '../logic/flow'
import { stateText, writeHere } from '../logic/link'
import { known, pageText, readPage } from '../logic/write'
import type { DiaryBook, HisPage } from '../types'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>() }))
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

const ME = { chatId: 'x', characterId: 'c2', charName: '小林', userName: '小猫' }
const page = (patch: Partial<HisPage> = {}): HisPage => ({ text: '今天下雨。', stickers: [], notes: [], say: '给你', ...patch })
const book = (patch: Partial<DiaryBook> = {}): DiaryBook => ({ id: 'c2', title: '', cover: 'navy', sheet: { paper: 'lined', tape: 'none' }, holder: 'him', since: 0, pace: 'soon', ...patch })
beforeAll(() => installFeatures([feature]))
beforeEach(async () => { await (await diaryRepo()).remove('c2') })

describe('讀他寫的一頁', () => {
  it('只收認得的貼紙、封面和紙；沒寫內容就不算', () => {
    const got = readPage(JSON.stringify({ title: '雨天', cover: 'wine', front: 'cat', look: { paper: 'grid', tape: 'nope' }, weather: '小雨', stickers: ['cat', 'nope', 'cat'], text: '第一行\\n第二行', notes: [{ quote: '四个会', text: '辛苦了' }, { quote: 'x' }], say: '还你' }), book(), true)
    expect(got).toMatchObject({ weather: '小雨', stickers: ['cat'], notes: [{ quote: '四个会', text: '辛苦了' }], say: '还你', book: { title: '雨天', cover: 'wine', sticker: 'cat', sheet: { paper: 'grid', tape: 'none' } } })
    expect(readPage('{"mood":"好"}', book(), false)).toBeUndefined()
  })
  it('沒照格式寫，但看得出是日記就照收；不是第一次就不換封面', () => {
    expect(readPage('今天很好。\n明天见。', book(), false)?.text).toBe('今天很好。\n明天见。')
    expect(readPage('{"text":"a","title":"b","cover":"wine"}', book(), false)?.book).toBeUndefined()
  })
})

it('多久寫好：馬上、一小時內、隔天傍晚以後', () => {
  const now = new Date(2027, 0, 31, 23, 50).getTime()
  expect(dueFor('now', now)).toBe(now)
  expect(dueFor('soon', now, 0) - now).toBe(8 * 60_000)
  expect(dueFor('soon', now, 1) - now).toBe(45 * 60_000)
  expect(new Date(dueFor('late', now, 0)).toString()).toBe(new Date(2027, 1, 1, 18, 0).toString())
})

describe('交換', () => {
  it('交出去以後他才看得到；他還回來時，批註寫在對的那一頁，找不到原文就寫在最近那頁', async () => {
    const repo = await diaryRepo()
    await repo.start('c2')
    await repo.save({ characterId: 'c2', text: '早上喝了咖啡。', stickers: [] })
    const later = await repo.save({ characterId: 'c2', text: '晚上开了四个会。', stickers: [], tucked: '纸条' })
    expect(known(await repo.pages('c2'))).toHaveLength(0)
    await handOver('c2')
    expect(await repo.book('c2')).toMatchObject({ holder: 'him' })
    expect(known(await repo.pages('c2'))).toHaveLength(2)
    const told = vi.fn<(e: AppEvents['companion:tell']) => void>()
    const off = on('companion:tell', told)
    await finish('c2', page({ notes: [{ quote: '咖啡', text: '少喝点' }, { quote: '没写过的', text: '辛苦了' }], tucked: '回头看', book: { cover: 'rose' } }))
    off()
    const rows = await repo.pages('c2')
    expect(rows.map((p) => [p.by, p.notes.map((n) => n.text)])).toEqual([['me', ['少喝点']], ['me', ['辛苦了']], ['him', []]])
    expect(rows.find((p) => p.id === later)).toMatchObject({ read: true, found: true })
    expect(rows[2]).toMatchObject({ given: true, tucked: '回头看' })
    expect(rows[2].read).toBeUndefined()
    expect(await repo.book('c2')).toMatchObject({ holder: 'me', cover: 'rose', adorned: true })
    expect(told).toHaveBeenCalledOnce()
    expect(told.mock.calls[0][0]).toMatchObject({ characterId: 'c2', text: '给你', share: { link: { screen: 'book', query: { with: 'c2', page: rows[2].id } } } })
    expect(told.mock.calls[0][0].share!.text).toContain('今天下雨')
  })
  it('日記本不在他那裡，就寫不進去；交出去的不能再改', async () => {
    const repo = await diaryRepo()
    await repo.start('c2')
    const id = await repo.save({ characterId: 'c2', text: '一', stickers: [] })
    expect(await repo.giveBack('c2', page())).toBeUndefined()
    await repo.hand('c2', 0)
    expect(await repo.save({ id, characterId: 'c2', text: '改', stickers: [] })).not.toBe(id)
    expect((await repo.page(id))?.text).toBe('一')
  })
})

describe('聊天裡', () => {
  it('還沒有日記本時由他開一本；寫完輪到你，他就不能再寫', async () => {
    const post = vi.fn()
    expect(await stateText('c2', '小猫')).toContain('还没有')
    expect(await writeHere('第一页。', { ...ME, post })).toBe(false)
    expect(post).toHaveBeenCalledOnce()
    expect(await (await diaryRepo()).pages('c2')).toHaveLength(1)
    expect(await stateText('c2', '小猫')).toContain('不能写')
    expect(await writeHere('再一页。', { ...ME, post })).toBe(false)
    expect(await (await diaryRepo()).pages('c2')).toHaveLength(1)
  })
  it('他記得交換過的內容；範例和沒交出去的不算', async () => {
    const know = chat.knows![0]
    expect(await know.build({ ...ME, characterId: 'c1' })).toBe('')
    const repo = await diaryRepo()
    await repo.start('c2')
    await repo.save({ characterId: 'c2', text: '秘密。', stickers: [] })
    expect(await know.build(ME)).toBe('')
    await repo.hand('c2', 0)
    expect(await know.build(ME)).toContain('秘密')
  })
  it('寫給他看的一頁有誰寫的、紙條和旁邊的字', () => {
    const text = pageText({ id: 'a', characterId: 'c2', by: 'me', at: 0, text: '内容', stickers: [], tucked: '纸条', notes: [{ id: 'n', quote: '内', text: '嗯', by: 'c2' }] }, '小猫')
    expect(text).toMatch(/小猫[\s\S]*内容[\s\S]*纸条[\s\S]*你在「内」旁边写：嗯/)
  })
})
