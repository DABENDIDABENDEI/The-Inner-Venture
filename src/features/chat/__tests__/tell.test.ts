// 他帶東西來找你：說的話拆成幾則、卡片放最後；沒聊過或被拉黑時改發通知。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const box = vi.hoisted(() => ({ contact: undefined as Record<string, unknown> | undefined, added: [] as unknown[][], sent: [] as unknown[], viewing: { value: '' }, banner: vi.fn(), answer: vi.fn(), usable: ['chat', 'sms'] }))
vi.mock('../logic/engine', () => ({ answer: box.answer, banner: box.banner, viewing: box.viewing, live: {}, reply: vi.fn() }))
vi.mock('@/ui', () => ({ showToast: (text: string) => box.sent.push(text) }))
vi.mock('@/core/events', () => ({ emit: (_: string, x: unknown) => box.sent.push(x) }))
vi.mock('@/core/feature', () => ({
  isUsable: (id: string) => box.usable.includes(id),
  loadRepo: async () => ({ getContact: async (id: string) => (box.contact?.id === id ? box.contact : undefined), latestWith: async () => (box.contact ? { contact: box.contact } : undefined), add: async (...args: unknown[]) => { box.added.push(args) } }),
}))
const { onEvent, onTell } = await import('../logic/tell')
const share = { title: '交换日记 第 2 页', text: '[日记]' }
const gift = { characterId: 'c1', text: '写好了\n自己翻', share, notice: { from: 'diary', text: '小林写好了' } }

describe('他帶東西來找你', () => {
  beforeEach(() => { box.contact = { id: 'him', name: '小林' }; box.added = []; box.sent = []; box.viewing.value = ''; box.usable = ['chat', 'sms']; box.banner.mockClear() })
  it('話一則一則，卡片最後；沒在看時算未讀並提醒', async () => {
    await onTell(gift)
    const [id, messages, options] = box.added[0] as [string, { text: string; share?: unknown; cue?: boolean }[], { unread: number }]
    expect(id).toBe('him')
    expect(messages.map((m) => m.text || m.share)).toEqual(['写好了', '自己翻', share])
    expect(messages.every((m) => m.cue)).toBe(true)
    expect(options.unread).toBe(3)
    expect(box.banner).toHaveBeenCalledOnce()
  })
  it('正在看那段對話時不提醒', async () => {
    box.viewing.value = 'him'
    await onTell(gift)
    expect((box.added[0][2] as { unread: number }).unread).toBe(0)
    expect(box.banner).not.toHaveBeenCalled()
  })
  it('沒聊過、被拉黑時改發通知；短信停用時只跳提醒', async () => {
    box.contact = undefined
    await onTell(gift)
    box.contact = { id: 'him', name: '小林', block: { at: 1 } }
    box.usable = ['chat']
    await onTell(gift)
    expect(box.added).toEqual([])
    expect(box.sent).toEqual([gift.notice, '小林写好了'])
  })
})

describe('別的功能在對話裡寫一行', () => {
  beforeEach(() => { box.contact = { id: 'him', name: '小林' }; box.added = []; box.answer.mockClear() })
  const event = { kind: 'take' as const, by: 'c1', to: 'me', text: '红包' }
  it('誰做的就算誰的；ask 才接著回話', async () => {
    await onEvent({ chatId: 'him', event })
    await onEvent({ chatId: 'him', event: { ...event, by: 'me', to: 'c1' }, ask: true })
    expect(box.added.map(([, messages]) => (messages as { from: string; who?: string }[])[0])).toMatchObject([{ from: 'them', who: 'c1' }, { from: 'me' }])
    expect(box.answer).toHaveBeenCalledExactlyOnceWith('him')
  })
  it('對話已經刪掉就不寫', async () => {
    await onEvent({ chatId: 'gone', event, ask: true })
    expect(box.added).toEqual([])
    expect(box.answer).not.toHaveBeenCalled()
  })
})
