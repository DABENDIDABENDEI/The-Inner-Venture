// 短信的存取：未讀、攔截、通知號碼、角色卡刪掉以後。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), cards: [] as { id: string; name: string; seed: number }[], n: 0 }))
vi.mock('@/core/storage', () => ({
  newId: () => `n${db.n++}`,
  collection: (name: string, seed: unknown[]) => {
    const rows = (): unknown[] => { if (!db.tables.has(name)) db.tables.set(name, structuredClone(seed)); return db.tables.get(name)! }
    return { list: async () => structuredClone(rows()), update: async (run: (rows: unknown[]) => unknown) => structuredClone(run(rows())) }
  },
}))
vi.mock('@/core/identity', () => ({ listCharacters: async () => db.cards }))
vi.mock('@/core/feature', () => ({ isUsable: () => true, getFeature: (id: string) => (id === 'games' ? { name: 'games.name', icon: 'gamepad' } : undefined) }))
const { default: repo } = await import('../data/mock')
const { noticeId } = await import('../data/senders')

const them = (text: string) => ({ from: 'them' as const, text })
const me = (text: string) => ({ from: 'me' as const, text })
const texts = async (id: string) => (await repo.getThread(id))!.messages.map((m) => m.text)

beforeEach(() => { db.tables.clear(); db.cards = [{ id: 'c1', name: '他', seed: 1 }, { id: 'new', name: '新来的', seed: 2 }] })

describe('短信', () => {
  it('範例只留角色卡還在的', async () => {
    expect((await repo.listThreads()).map((t) => t.id)).toEqual(['c1'])
  })
  it('每位角色各自一段，沒傳過的是空的，沒有的人找不到', async () => {
    await repo.add('new', [me('你好')])
    expect(await texts('new')).toEqual(['你好'])
    expect(await texts('c1')).not.toContain('你好')
    expect(await repo.getThread('nobody')).toBeUndefined()
    await expect(repo.add('nobody', [me('你好')])).rejects.toThrow()
  })
  it('沒在看才加未讀；回了代表前面的看過了，主動發的不算', async () => {
    await repo.add('new', [me('在吗')])
    expect((await repo.add('new', [them('路过花店')], { away: true, alone: true }))).toMatchObject({ unread: 1, alone: 1 })
    expect((await repo.getThread('new'))!.messages[0].state).toBe('sent')
    expect(await repo.add('new', [them('在')])).toMatchObject({ unread: 1, last: '在' })
    expect((await repo.getThread('new'))!.messages[0].state).toBe('read')
    await repo.markRead('new')
    expect(await repo.add('new', [me('嗯')])).toMatchObject({ unread: 0, alone: 0 })
  })
  it('拉黑以後攔下來不算未讀，刪掉攔下的會少一則，解除就歸零', async () => {
    await repo.setBlocked('new', true)
    expect(await repo.add('new', [them('喂'), them('理我')], { away: true })).toMatchObject({ unread: 0, held: 2 })
    const { messages } = (await repo.getThread('new'))!
    expect(messages.map((m) => [m.text, !!m.held])).toEqual([['blocked', false], ['喂', true], ['理我', true]])
    await repo.removeMessages('new', [messages[1].id])
    expect((await repo.getThread('new'))!.thread.held).toBe(1)
    await repo.setBlocked('new', false)
    expect((await repo.getThread('new'))!.thread).toMatchObject({ held: 0, last: '理我' })
  })
  it('重新生成換掉舊的那幾則', async () => {
    await repo.add('new', [them('一'), them('二')])
    const old = (await repo.getThread('new'))!.messages.map((m) => m.id)
    await repo.add('new', [them('三')], { replace: old })
    expect(await texts('new')).toEqual(['三'])
  })
  it('通知號碼照功能的名稱和圖示，不用有角色卡', async () => {
    expect(await repo.add(noticeId('games'), [them('轮到你了')], { away: true })).toMatchObject({ notice: 'gamepad', unread: 1 })
    expect(await repo.add(noticeId('app'), [them('更新内容')])).toMatchObject({ notice: 'bell' })
  })
  it('清空後不再主動發；刪角色卡時整段拿掉', async () => {
    await repo.add('new', [me('你好')])
    await repo.clear('new')
    expect((await repo.getThread('new'))!.thread).toMatchObject({ last: '', every: 0 })
    await repo.removeWith('c1')
    expect((await repo.listThreads()).map((t) => t.id)).toEqual(['new'])
    expect(await texts('c1')).toEqual([])
  })
})
