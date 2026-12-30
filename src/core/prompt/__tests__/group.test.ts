// 群聊的提示詞：每位成員的資料、各自的私聊、名字寫在每句前面、規則一定在。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const world = vi.hoisted(() => ({ private: {} as Record<string, unknown>, presets: [] as unknown[] }))
const CARDS: Record<string, object> = {
  c1: { id: 'c1', name: '陆沉', tagline: '话少', personality: '{{char}}嘴硬', scenario: '', examples: '{{char}}：哦' },
  c2: { id: 'c2', name: '小林', tagline: '编剧', personality: '爱起哄', scenario: '' },
}
vi.mock('@/core/feature', async (load) => ({
  ...await load<object>(), isUsable: () => true,
  loadRepo: async (id: string) => ({
    character: { get: async (x: string) => CARDS[x] }, worldbook: { entriesFor: async () => [] },
    prompts: { list: async () => ({ presets: world.presets, activeId: 'p1' }) }, chat: { latestWith: async (x: string) => world.private[x] },
  })[id],
}))
vi.mock('@/core/identity', async (load) => ({ ...await load<object>(), meFor: async () => ({ id: 'p1', name: '阿渡', bio: '上班族' }), listCharacters: async () => [] }))
const { contextFor } = await import('../context')
const { assemblePrompt } = await import('../assemble')

const group = (more = {}) => ({ id: 'g', name: '周末去哪', members: [{ id: 'c1', name: '陆沉', nick: '老陆' }, { id: 'c2', name: '小林' }], ...more })
const talk = [
  { id: '1', from: 'me' as const, text: '', event: { kind: 'join' as const, by: 'me', to: 'c1,c2' } },
  { id: '2', from: 'them' as const, text: '早', who: 'c2' },
  { id: '3', from: 'me' as const, text: '早' },
]
const textOf = async (contact = group(), messages: Parameters<typeof contextFor>[0]['messages'] = talk) => assemblePrompt(await contextFor({ contact, messages })).lines
beforeEach(() => {
  world.presets = [{ id: 'p1', name: '线上', mode: 'online', blocks: [{ title: '', role: 'system', on: true, text: '我的提示词 {{char}}' }] }]
  world.private = { c2: { contact: { id: 'x', name: '小林', memory: '阿渡怕黑', bond: { name: '损友', feeling: '' } }, messages: [{ id: 'a', from: 'me', text: '别告诉老陆' }] } }
})

describe('群聊的提示詞', () => {
  it('每位成員的角色卡都在，名字換成群暱稱', async () => {
    const all = (await textOf()).map((l) => l.content).join('\n')
    expect(all).toMatch(/【老陆】\n名字：老陆（陆沉）/)
    expect(all).toMatch(/老陆嘴硬/)
    expect(all).toMatch(/【小林】[\s\S]*爱起哄/)
    expect(all).toMatch(/上班族/)
    expect(all).not.toMatch(/我的提示词/)
  })
  it('聊天記錄每句前面有名字，事件寫成一句話', async () => {
    expect((await textOf()).filter((l) => l.historyId).map((l) => [l.role, l.content])).toEqual([['user', '（阿渡邀请老陆、小林进了群）'], ['assistant', '小林：早'], ['user', '阿渡：早']])
  })
  it('各自和你的私聊只寫在本人名下；關掉互通就沒有', async () => {
    const all = (await textOf()).map((l) => l.content).join('\n')
    expect(all).toMatch(/【小林】\n阿渡怕黑\n损友\n[\s\S]*阿渡：别告诉老陆/)
    expect((await textOf(group({ recall: false }))).map((l) => l.content).join('\n')).not.toMatch(/阿渡怕黑/)
  })
  it('自己選了提示詞組，群聊的寫法還是會補上', async () => {
    const lines = await textOf(group({ presetId: 'p1' }))
    expect(lines[0].content).toBe('我的提示词 老陆、小林')
    expect(lines.some((l) => l.content.includes('名字：内容'))).toBe(true)
    expect(lines.at(-1)!.content).toMatch(/每行开头都要有名字/)
  })
  it('被禁言的寫清楚，不算在會說話的人裡', async () => {
    const ctx = await contextFor({ contact: { ...group(), members: [{ id: 'c1', name: '陆沉' }, { id: 'c2', name: '小林', muted: true }] }, messages: talk })
    expect(ctx.variables.char).toBe('陆沉')
    expect(ctx.variables.char_card).toMatch(/小林现在被禁言了/)
    expect(ctx.group).toBe('周末去哪')
  })
})
