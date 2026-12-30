// 自動整理記憶：什麼時候整理、讀回覆、套用時不動使用者寫的。
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MemoryItem } from '@/core/prompt'
import type { ChatContact, ChatMessage, ContactPatch } from '../types'

const db = vi.hoisted(() => ({ thread: undefined as unknown, kept: vi.fn(), ask: vi.fn() }))
vi.mock('@/core/ai', async (load) => ({ ...await load<object>(), aiReady: { value: true } }))
vi.mock('@/core/identity', async (load) => ({ ...await load<object>(), listCharacters: async () => [], meFor: async () => undefined }))
vi.mock('@/core/prompt', async (load) => ({ ...await load<object>(), askOnce: db.ask }))
vi.mock('@/core/feature', async (load) => ({ ...await load<object>(), loadRepo: async () => ({
  getThread: async () => structuredClone(db.thread),
  change: async (_: string, run: (c: ChatContact) => ContactPatch) => { const t = db.thread as { contact: ChatContact }; Object.assign(t.contact, run(t.contact)) },
  markKept: db.kept,
}) }))
const { applyChanges, autoTidy, everyOf, freshLines, readChanges } = await import('../logic/autoMemory')

const item = (id: string, text: string, by?: MemoryItem['by']): MemoryItem => ({ id, text, at: 1, ...(by ? { by } : {}) })
const talk = (n: number, from = 0): ChatMessage[] => Array.from({ length: n }, (_, i) => ({ id: `m${from + i}`, from: i % 2 ? 'them' : 'me', text: `第${from + i}句`, at: from + i + 1 }))
const him = (more: Partial<ChatContact> = {}): ChatContact => ({ id: 'x', name: '陆沉', seed: 1, status: '', characterId: 'c1', ...more })

describe('什麼時候整理', () => {
  it('聊滿五十則；事件不算；整理過的不再看；關掉就不整理', () => {
    expect(everyOf()).toBe(50)
    expect(freshLines({ contact: him(), messages: talk(49) })).toBeUndefined()
    expect(freshLines({ contact: him(), messages: [...talk(49), { ...talk(1, 49)[0], event: { kind: 'poke' } }] })).toBeUndefined()
    expect(freshLines({ contact: him(), messages: talk(50) })).toHaveLength(50)
    expect(freshLines({ contact: him({ tidied: 30 }), messages: talk(70) })).toBeUndefined()
    expect(freshLines({ contact: him({ memoryEvery: 30, tidied: 30 }), messages: talk(70) })?.[0].text).toBe('第30句')
    expect(freshLines({ contact: him({ memoryEvery: 0 }), messages: talk(400) })).toBeUndefined()
    expect(freshLines({ contact: him(), messages: talk(400) })).toHaveLength(120)
  })
})
describe('讀回覆', () => {
  it('新的、改掉的、合成一件的，帶關鍵字的', () => {
    expect(readChanges('- 约好周六看展\n1. 阿渡怕打雷｜打雷、下雨\n3 → 展览改到周日\n编号 2、4 -> 都喜欢猫\n没有')).toEqual([
      { of: [], text: '约好周六看展', keywords: [] }, { of: [], text: '阿渡怕打雷', keywords: ['打雷', '下雨'] },
      { of: [3], text: '展览改到周日', keywords: [] }, { of: [2, 4], text: '都喜欢猫', keywords: [] }])
    expect(readChanges('没有。')).toEqual([])
  })
})
describe('套用', () => {
  const items = [item('a', '周六看展', 'him'), item('b', '我写的', 'me'), item('c', '喜欢猫', 'him'), item('d', '家里有只橘猫', 'him')]
  const listed = [items[0], items[2], items[3]]
  it('只改 AI 寫的，原文留著；重複的不加', () => {
    const { items: out, kept } = applyChanges(items, readChanges('1 → 周六一起看了展\n2、3 → 喜欢猫，家里有只橘猫\n我写的。\n怕打雷'), listed, 9)
    expect(out.map((x) => x.text)).toEqual(['怕打雷', '周六一起看了展', '我写的', '喜欢猫，家里有只橘猫'])
    expect(out[1]).toMatchObject({ id: 'a', by: 'him', at: 9, sources: [{ text: '周六看展' }] })
    expect(out[3].sources?.map((x) => x.text)).toEqual(['喜欢猫', '家里有只橘猫'])
    expect(kept).toEqual(['周六一起看了展', '喜欢猫，家里有只橘猫', '怕打雷'])
  })
  it('問的這段時間被刪掉或改過的就不動', () => {
    const now = [item('a', '周六看展，我改过', 'him'), items[1]]
    expect(applyChanges(now, readChanges('1 → 新的\n2 → 也是新的'), listed).items).toEqual(now)
  })
  it('一次最多加五件', () => {
    expect(applyChanges([], readChanges('一一\n二二\n三三\n四四\n五五\n六六'), []).kept).toHaveLength(5)
  })
})
describe('整條路', () => {
  beforeEach(() => { db.ask.mockReset(); db.kept.mockReset() })
  it('記下以後往前推進，沒有新的事也不會每次都問', async () => {
    db.thread = { contact: him({ memory: '旧的一条' }), messages: talk(50) }
    db.ask.mockResolvedValueOnce('怕打雷')
    expect(await autoTidy('x', 'm49')).toEqual(['怕打雷'])
    expect(db.kept).toHaveBeenCalledWith('x', 'm49', ['怕打雷'])
    expect((db.thread as { contact: ChatContact }).contact).toMatchObject({ tidied: 50, memory: '怕打雷\n旧的一条' })
    expect(await autoTidy('x', 'm49')).toEqual([])
    expect(db.ask).toHaveBeenCalledTimes(1)
  })
  it('失敗時再多聊十則才重試，記憶不動', async () => {
    db.thread = { contact: him(), messages: talk(50) }
    db.ask.mockRejectedValueOnce(new Error('no'))
    await expect(autoTidy('x', 'm49')).rejects.toThrow()
    expect(await autoTidy('x', 'm49')).toEqual([])
    db.thread = { contact: him(), messages: talk(60) }
    db.ask.mockResolvedValueOnce('没有')
    expect(await autoTidy('x', 'm59')).toEqual([])
    expect(db.ask).toHaveBeenCalledTimes(2)
    expect((db.thread as { contact: ChatContact }).contact.tidied).toBe(60)
    expect(db.kept).not.toHaveBeenCalled()
  })
})
