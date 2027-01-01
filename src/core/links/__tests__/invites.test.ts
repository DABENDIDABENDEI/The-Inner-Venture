// 邀請：名稱寫得不太一樣也認得、缺細節不發、功能停用後不能再接受；正在一起做的事讀不到就跳過。
import { beforeEach, expect, it, vi } from 'vitest'
import type { InviteDef, NowItem } from '@/core/feature'

const app = vi.hoisted(() => ({ features: [] as unknown[], off: '' }))
vi.mock('@/core/feature', () => ({ installed: { get value() { return app.features } }, isUsable: (id: string) => id !== app.off }))
vi.mock('@/core/i18n', () => ({ i18n: { global: { t: (key: string) => key } }, everyWay: (key: string) => [key], labeled: (a: string, b: string) => `${a}：${b}` }))
vi.mock('@/core/wording', () => ({ wording: (key: string) => key }))
const { acceptInvite, inviteName, makeInvite, openInvites, togetherNow } = await import('../index')

const ctx = { chatId: 'a', characterId: 'c', charName: '他', userName: '我' }
const accept = vi.fn(async () => {})
const def = (label: string, more: Partial<InviteDef> = {}): InviteDef => ({ id: label, label, icon: 'x', card: async (_, detail) => ({ title: label, note: detail, text: label }), accept, ...more })
const bar = (build: () => Promise<NowItem | undefined>) => [{ id: 'open', build }]
beforeEach(() => {
  accept.mockClear()
  app.off = ''
  app.features = [
    { id: 'games', chat: { invites: [def('象棋'), def('跳棋')], now: bar(async () => ({ icon: 'x', text: '轮到你', link: { feature: 'games' } })) } },
    { id: 'calendar', chat: { invites: [def('约定', { needs: true, detail: 'how' }), def('空', { card: async () => undefined })], now: bar(async () => { throw new Error('no') }) } },
    { id: 'music', chat: { now: bar(async () => undefined) } },
  ]
})

it('名稱多寫幾個字也對得上，細節跟著卡片走', async () => {
  expect(await makeInvite(ctx, '象棋｜输的人请奶茶')).toMatchObject({ title: '象棋', note: '输的人请奶茶', icon: 'x', invite: { key: 'games/象棋', detail: '输的人请奶茶' } })
  expect((await makeInvite(ctx, '「下一局跳棋」'))?.invite).toEqual({ key: 'games/跳棋' })
})
it('沒有這種邀請、缺了一定要寫的細節、或現在不能邀，就不發', async () => {
  expect(await makeInvite(ctx, '跳伞')).toBeUndefined()
  expect(await makeInvite(ctx, '')).toBeUndefined()
  expect(await makeInvite(ctx, '约定')).toBeUndefined()
  expect(await makeInvite(ctx, '空')).toBeUndefined()
})
it('功能停用後不再邀請，也不會執行；舊卡片仍叫得出名字', async () => {
  const card = (await makeInvite(ctx, '象棋｜一局'))!
  await acceptInvite(ctx, card)
  expect(accept).toHaveBeenCalledWith(ctx, '一局')
  app.off = 'games'
  await acceptInvite(ctx, card)
  expect(accept).toHaveBeenCalledTimes(1)
  expect(openInvites().map((x) => x.key)).toEqual(['calendar/约定', 'calendar/空'])
  expect(inviteName('games/象棋')).toBe('象棋')
  expect(inviteName('gone/x')).toBe('')
})
it('正在一起做的事：讀不到的跳過，沒有角色就沒有', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect((await togetherNow(ctx)).map((x) => x.key)).toEqual(['games/open'])
  expect(await togetherNow({ ...ctx, characterId: undefined })).toEqual([])
})
