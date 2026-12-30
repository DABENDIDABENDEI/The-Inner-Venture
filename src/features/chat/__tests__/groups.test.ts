// 群聊的存取，和成員在群裡做的事算在誰身上。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), cards: [] as { id: string; name: string; seed: number }[], n: 0 }))
const act = vi.hoisted(() => ({ run: vi.fn() }))
vi.mock('@/core/storage', () => ({
  newId: () => `n${db.n++}`, readSetting: (_: string, d: unknown) => d, writeSetting: () => {},
  collection: (name: string, seed: unknown[]) => {
    const rows = (): unknown[] => { if (!db.tables.has(name)) db.tables.set(name, structuredClone(seed)); return db.tables.get(name)! }
    return { list: async () => structuredClone(rows()), update: async (run: (rows: unknown[]) => unknown) => structuredClone(run(rows())) }
  },
}))
vi.mock('@/core/identity', async (load) => ({ ...await load<object>(), listCharacters: async () => db.cards, meFor: async () => ({ id: 'p1', name: '阿渡' }) }))
vi.mock('@/core/feature', async (load) => ({ ...await load<object>(), loadRepo: async () => (await import('../data/mock')).default }))
vi.mock('@/core/links', async (load) => ({ ...await load<object>(), knownTags: () => ['poke', 'nick', 'post', 'groupname'], runActions: act.run }))
const { default: repo } = await import('../data/mock')
const { readReply, toMessages } = await import('../logic/speak')
const { groupActs, groupTalk, readPoke } = await import('../logic/groupActs')

beforeEach(() => {
  db.tables.clear()
  db.cards = [{ id: 'c1', name: '陆沉', seed: 1 }, { id: 'c2', name: '小林', seed: 3 }, { id: 'c3', name: '暹罗', seed: 4 }]
  act.run.mockReset().mockResolvedValue([])
})
const open = async (id: string) => (await repo.getThread(id))!
const events = async (id: string) => (await open(id)).messages.map((m) => m.event)

describe('群聊的存取', () => {
  it('建群：沒取名用成員名字，邀請寫在對話裡，不會被當成一對一', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    const { contact } = await open(id)
    expect(contact).toMatchObject({ name: '陆沉、小林', personaId: 'p1' })
    expect(contact.characterId).toBeUndefined()
    expect(await events(id)).toEqual([{ kind: 'join', by: 'me', to: 'c1,c2' }])
    expect((await repo.latestWith('c1'))?.contact.members).toBeUndefined()
    await expect(repo.createGroup({ members: ['nobody'] })).rejects.toThrow()
  })
  it('角色卡改名後，群裡也跟著改；取過群名就用群名', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    db.cards[1].name = '林林'
    expect((await open(id)).contact.name).toBe('陆沉、林林')
    await repo.update(id, { nickname: '周末去哪' })
    expect((await open(id)).contact.name).toBe('周末去哪')
  })
  it('進群、移出、暱稱和禁言', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    await repo.setMember(id, 'c2', { nick: '爱哭鬼', muted: true })
    await repo.seat(id, ['c2', 'c3'])
    const { contact } = await open(id)
    expect(contact.members).toMatchObject([{ id: 'c2', nick: '爱哭鬼', muted: true }, { id: 'c3' }])
    expect(contact.left).toMatchObject([{ id: 'c1' }])
    expect((await events(id)).slice(1)).toEqual([{ kind: 'leave', to: 'c1' }, { kind: 'join', by: 'me', to: 'c3' }])
  })
  it('刪掉角色：離開群聊；群裡只有他時整個刪掉', async () => {
    const two = await repo.createGroup({ members: ['c1', 'c2'] })
    const one = await repo.createGroup({ members: ['c1'] })
    await repo.removeWith('c1')
    expect((await open(two)).contact.members?.map((m) => m.id)).toEqual(['c2'])
    expect(await repo.getThread(one)).toBeUndefined()
  })
  it('以前的讀書會補上成員', async () => {
    db.tables.set('chat_threads', [{ contact: { id: 'club', name: '读书会', seed: 2, status: '5 位成员' }, unread: 0 }])
    expect((await open('club')).contact).toMatchObject({ name: '读书会', status: '', members: [{ id: 'c1', name: '陆沉' }, { id: 'c2' }, { id: 'c3' }] })
  })
})

describe('在群裡做事', () => {
  const ctx = { variables: { char: '陆沉、小林', user: '阿渡' } } as unknown as Parameters<typeof readReply>[2]
  it('做的事掛在說話的那位下面，拍一拍排在那句後面', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    const { contact } = await open(id)
    act.run.mockImplementation(async ([{ tag }], link) => {
      if (tag !== 'poke') return ['发了动态']
      link.post({ event: { kind: 'poke', by: link.characterId, to: 'c2' } })
      return []
    })
    const out = await toMessages(readReply('小林：看我发的\n<post>云</post>\n陆沉：无聊\n<poke>小林</poke>\n小林：喂', contact, ctx), contact, ctx, 't')
    expect(out.map((m) => [m.who, m.text, m.did?.[0], m.event?.kind])).toEqual([['c2', '看我发的', '发了动态', undefined], ['c1', '无聊', undefined, undefined], ['c1', '', undefined, 'poke'], ['c2', '喂', undefined, undefined]])
    expect(new Set(out.map((m) => m.turn))).toEqual(new Set(['t']))
    expect(act.run.mock.calls.map(([, link, , reach]) => [link.characterId, link.charName, reach])).toEqual([['c2', '小林', 'group'], ['c1', '陆沉', 'group']])
  })
  it('收下紅包這種 first 的，寫在他這次說的話前面，不管標記寫在哪', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    const { contact } = await open(id)
    act.run.mockImplementation(async (_, link) => { link.post({ first: true, event: { kind: 'take', by: link.characterId, to: 'me' } }); return [] })
    const out = await toMessages(readReply('陆沉：早\n小林：谢谢\n小林：下次请你\n<post>收下</post>', contact, ctx), contact, ctx, 't')
    expect(out.map((m) => [m.who, m.text || m.event?.kind])).toEqual([['c1', '早'], ['c2', 'take'], ['c2', '谢谢'], ['c2', '下次请你']])
    expect(out.every((m) => !('first' in m))).toBe(true)
  })
  it('拍一拍看得懂拍誰、拍哪裡', () => {
    const group = { members: [{ id: 'c1', name: '陆沉', nick: '老陆', seed: 1 }, { id: 'c2', name: '小林', seed: 3 }] }
    expect(readPoke('小林 的脑袋', group, '阿渡')).toEqual({ to: 'c2', text: '的脑袋' })
    expect(readPoke('老陆', group, '阿渡')).toEqual({ to: 'c1', text: '' })
    expect(readPoke('阿渡的头', group, '阿渡')).toEqual({ to: 'me', text: '的头' })
    expect(readPoke('的头', undefined, '阿渡')).toEqual({ to: 'me', text: '的头' })
  })
  it('改群名和群暱稱：一樣的不重複改', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'] })
    const post = vi.fn()
    const link = { chatId: id, characterId: 'c1', charName: '陆沉', userName: '阿渡', post }
    const run = (tag: string, text: string) => groupActs.find((a) => a.tag === tag)!.run(text, link)
    await run('groupname', '「周末去哪」')
    await run('groupname', '周末去哪')
    await run('nick', '小林：爱哭鬼')
    await run('nick', '小林：爱哭鬼')
    await run('nick', '老陆')
    expect(post.mock.calls.map(([x]) => x.event)).toEqual([{ kind: 'rename', by: 'c1', text: '周末去哪' }, { kind: 'nick', by: 'c1', to: 'c2', text: '爱哭鬼' }, { kind: 'nick', by: 'c1', to: 'c1', text: '老陆' }])
    expect((await open(id)).contact).toMatchObject({ name: '周末去哪', members: [{ nick: '老陆' }, { nick: '爱哭鬼' }] })
  })
  it('私聊時記得群裡聊過的；關掉互通就不說', async () => {
    const id = await repo.createGroup({ members: ['c1', 'c2'], name: '周末去哪' })
    await repo.add(id, [{ from: 'me', text: '去爬山吗' }, { from: 'them', text: '不去', who: 'c2' }])
    const link = { chatId: 'x', characterId: 'c1', charName: '陆沉', userName: '阿渡' }
    db.tables.set('chat_threads', (db.tables.get('chat_threads') as { contact: { id: string } }[]).filter((r) => r.contact.id === id))
    expect(await groupTalk(link)).toMatch(/阿渡：去爬山吗\n小林：不去/)
    await repo.update(id, { recall: false })
    expect(await groupTalk(link)).toBe('')
  })
})
