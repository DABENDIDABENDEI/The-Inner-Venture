// 角色在聊天裡更新自己的手機：真的寫進去、一樣的不會寫第二次，而且知道已經有什麼。
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatLinkContext } from '@/core/feature'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>() }))
vi.mock('@/core/storage', () => ({
  newId: () => `t${Math.random()}`,
  readSetting: (_: string, fallback: unknown) => fallback,
  writeSetting: () => undefined,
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
vi.mock('@/core/feature', () => ({ loadRepo: async () => repo, isUsable: () => false }))
vi.mock('@/core/identity', () => ({ SAMPLE_CHARACTER: 'c1', callMe: () => '小雨', meFor: async () => undefined }))
vi.mock('@/core/wording', () => ({ wording: (key: string, args: object) => `${key} ${JSON.stringify(args)}` }))
const { default: repo } = await import('../data/mock')
const { chat } = await import('../chat')
const ctx = (characterId = 'c9') => ({ chatId: 'x', characterId, charName: '他', userName: '小雨' }) as ChatLinkContext
const act = (tag: string, text: string) => chat.actions!.find((a) => a.tag === tag)!.run(text, ctx())
const knows = (id: string) => chat.knows!.find((k) => k.id === id)!.build(ctx())
beforeEach(() => repo.clear('c9'))

describe('他自己更新手機', () => {
  it('備忘錄、照片和密碼寫進去，再做一次一樣的不算', async () => {
    for (const [tag, text] of [['memo', '下班买\n牛奶'], ['photo', '窗边的猫\n又来了'], ['passcode', '0412\n第一次去海边']]) {
      expect(await act(tag, text), tag).toBeUndefined()
      expect(await act(tag, text), tag).toBe(false)
    }
    expect(await repo.contents('c9')).toMatchObject({ lock: { code: '0412' }, memos: [{ title: '下班买', body: '牛奶' }], shots: [{ what: '窗边的猫', note: '又来了' }], fresh: ['memo', 'album'] })
    expect(await act('memo', '下班买\n牛奶、伞')).toBeUndefined()
    expect((await repo.app('c9', 'memo')).memos.map((m) => m.body)).toEqual(['牛奶、伞'])
  })
  it('密碼格式不對不動，說不設才取消', async () => {
    await act('passcode', '0412\n提示')
    expect(await act('passcode', '改成生日')).toBe(false)
    expect(await repo.unlock('c9', '0000')).toBe(false)
    expect(await repo.unlock('c9', '0412')).toBe(true)
    expect(await act('passcode', '不设')).toBeUndefined()
    expect(await act('passcode', '不设')).toBe(false)
    expect(await repo.unlock('c9', '')).toBe(true)
  })
  it('知道自己手機裡有什麼；空的就不說', async () => {
    expect(await knows('phone')).toBe('')
    await act('memo', '下班买\n牛奶')
    await act('passcode', '0412\n第一次去海边')
    const text = await knows('phone')
    for (const part of ['下班买：牛奶', 'ai.lock']) expect(text).toContain(part)
  })
  it('你看過他的手機：沒被發現時他不知道，發現之後記得看到了什麼', async () => {
    expect(await knows('seen')).toBe('')
    await act('memo', '一\n二')
    await repo.opened('c9')
    await repo.looked('c9', 'memo')
    expect(await knows('seen')).toBe('')
    expect(await repo.contents('c9')).toMatchObject({ fresh: [], peek: { apps: ['memo'] } })
    await repo.caught('c9', ['看了備忘錄'])
    expect(await knows('seen')).toContain('- 看了備忘錄')
  })
  it('換桌布：寫畫面就換，一樣的不算；沒傳過照片時不能用照片', async () => {
    expect(await act('wallpaper', '雨夜的窗')).toBeUndefined()
    expect(await act('wallpaper', '雨夜的窗')).toBe(false)
    expect(await act('wallpaper', '照片')).toBe(false)
    expect((await repo.contents('c9')).look).toMatchObject({ wall: '雨夜的窗' })
  })
  it('用他的手機發訊息，記得是你發的；找到的東西只算一次', async () => {
    await repo.fill('c9', { memos: [], shots: [], visits: [], songs: [], bills: [], calls: [], chats: [{ name: '小林', at: 1, lines: [{ from: 'them', text: '在？' }] }] })
    const [chat9] = (await repo.contents('c9')).chats
    await repo.addLine('c9', chat9.id, '在的', true)
    await repo.addLine('c9', chat9.id, '周末打球？', false)
    expect((await repo.contents('c9')).chats[0].lines.slice(1)).toEqual([{ from: 'him', text: '在的', you: true }, { from: 'them', text: '周末打球？' }])
    expect(await repo.found('c9', 'draft')).toBe(true)
    expect(await repo.found('c9', 'draft')).toBe(false)
  })
  it('範例內容只屬於範例裡的他；清空後也不會回來', async () => {
    expect((await repo.contents('c8')).memos).toEqual([])
    expect((await repo.contents('c1')).lock?.code).toBe('0520')
    await repo.setEvery('c1', 8)
    await repo.clear('c1')
    expect(await repo.contents('c1')).toEqual({ id: 'c1', shots: [], visits: [], songs: [], bills: [], calls: [], chats: [], memos: [], every: 8 })
  })
})
