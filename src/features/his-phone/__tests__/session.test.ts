// 放下手機之後，他會不會發現：照設定的機會；沒打開任何東西不算；你自己提了就不用再發現。
import { beforeEach, describe, expect, it, vi } from 'vitest'

const told = vi.hoisted(() => ({ cues: [] as { characterId: string; about: string; sure?: boolean }[], caught: [] as string[][], chance: undefined as string | undefined }))
vi.mock('@/core/events', () => ({ emit: (_: string, cue: (typeof told.cues)[number]) => told.cues.push(cue) }))
vi.mock('@/core/identity', () => ({ callMe: () => '小雨', meFor: async () => undefined }))
vi.mock('@/core/i18n', () => ({ i18n: { global: { t: (key: string, args: object) => `${key} ${JSON.stringify(args)}` } } }))
vi.mock('@/core/wording', () => ({ wording: (key: string, args: object) => `${key} ${JSON.stringify(args)}` }))
vi.mock('../logic/refresh', () => ({ phoneRepo: async () => ({ contents: async () => ({ catch: told.chance }), caught: async (_: string, seen: string[]) => { told.caught.push(seen) } }) }))
const { begin, confess, finish, openApp, saw, sentAs } = await import('../logic/session')

const settle = (): Promise<void> => new Promise((r) => { setTimeout(r, 5) })
async function peek(luck: number, more: () => void = () => undefined): Promise<void> {
  begin('c1')
  openApp('c1', 'memo')
  saw('c1', '看了备忘录')
  more()
  finish(luck, 0)
  await settle()
}
beforeEach(() => Object.assign(told, { cues: [], caught: [], chance: undefined }))

describe('放下手機之後', () => {
  it('運氣不好就被發現，聊天會收到看了什麼', async () => {
    await peek(0.9)
    expect(told.cues).toEqual([])
    await peek(0.1)
    expect(told.cues).toHaveLength(1)
    expect(told.cues[0]).toMatchObject({ characterId: 'c1', sure: true })
    expect(told.cues[0].about).toContain('看了备忘录')
    expect(told.caught[0][0]).toBe('看了备忘录')
  })
  it('設成不會就永遠不會，設成每次就一定會', async () => {
    told.chance = 'never'
    await peek(0)
    expect(told.cues).toEqual([])
    told.chance = 'always'
    await peek(0.99)
    expect(told.cues).toHaveLength(1)
  })
  it('用他的手機發過訊息，一定會發現', async () => {
    await peek(0.99, () => sentAs('c1', '发给小林'))
    expect(told.cues).toHaveLength(1)
  })
  it('只解鎖沒打開東西不算；自己在聊天裡提了，就只記下來', async () => {
    begin('c1')
    finish(0, 0)
    await settle()
    expect(told.caught).toEqual([])
    begin('c1')
    openApp('c1', 'album')
    saw('c1', '看了照片')
    await confess('c1')
    finish(0, 0)
    await settle()
    expect(told).toMatchObject({ caught: [['看了照片']], cues: [] })
  })
})
