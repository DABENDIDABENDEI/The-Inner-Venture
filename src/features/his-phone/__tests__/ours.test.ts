// 他手機裡真的聊天：語音、照片、通話、分享怎麼顯示，群聊寫清楚誰說的，鎖屏列出群裡的最後一句。
import { describe, expect, it, vi } from 'vitest'

const me = { name: '小雨', seed: 4 }
const members = [{ id: 'c1', name: '他', seed: 1 }, { id: 'c2', name: '小林', nick: '班长', seed: 2, muted: true }]
const club = { contact: { id: 'club', name: '读书会', seed: 3, members, left: [{ id: 'c3', name: '暹罗', seed: 5 }] }, messages: [
  { id: 'g1', from: 'them', who: 'c1', text: '看完了吗', at: 1 },
  { id: 'g2', from: 'me', text: '还没', at: 2, stars: [{ by: 'c1', at: 20 }, { by: 'c2', at: 21 }] },
  { id: 'g3', from: 'them', who: 'c1', text: '', event: { kind: 'poke' }, at: 3 },
  { id: 'g4', from: 'them', who: 'c3', text: '喵', at: 4 },
  { id: 'g5', from: 'them', who: 'c2', text: '我在路上', voice: { seconds: 2 }, at: 5 },
] }
const ours = { contact: {}, messages: [
  { id: 'm1', from: 'me', text: '', imageId: 'pic', at: 1, stars: [{ by: 'c1', at: 30 }, { by: 'me', at: 31 }] },
  { id: 'm2', from: 'them', text: '', call: { state: 'done', seconds: 60 }, at: 2 },
  { id: 'm3', from: 'them', text: '', call: { state: 'cancelled' }, at: 3 },
  { id: 'm4', from: 'me', text: '', share: { title: '一起听歌' }, at: 4 },
] }
const chat = { latestWith: async () => ours, groupsWith: async () => [club, { contact: { id: 'new', name: '新的群', seed: 6, members }, messages: [] }] }
vi.mock('@/core/feature', () => ({ loadRepo: async () => chat, isUsable: () => true }))
vi.mock('@/core/identity', () => ({ callMe: () => '小雨', meFor: async () => me }))
vi.mock('@/core/i18n', () => ({ i18n: { global: { t: (key: string) => `[${key.split('.').at(-1)}]` } }, labeled: (a: string, b: string) => `${a}：${b}` }))
const { noticesFrom, ourChat, ourGroups, ourKept } = await import('../data/ours')

describe('他手機裡真的聊天', () => {
  it('和你的那段：照片、通話、分享都在，取消的電話不算', async () => {
    expect((await ourChat('c1'))!.lines).toEqual([
      { from: 'them', kind: 'photo', assetId: 'pic', text: '' }, { from: 'him', kind: 'call', text: '' }, { from: 'them', kind: 'card', text: '一起听歌' },
    ])
  })
  it('群聊：他說的在右邊，其他人（和你、離開的人）寫名字；還沒說過話的群不列', async () => {
    const [log, ...more] = await ourGroups('c1')
    expect(more).toEqual([])
    expect(log).toMatchObject({ id: 'club', name: '读书会', at: 5, group: true })
    expect(log.lines.map((l) => [l.from, l.by?.name, l.text])).toEqual([['him', undefined, '看完了吗'], ['them', '小雨', '还没'], ['them', '暹罗', '喵'], ['them', '班长', '我在路上']])
    expect(log.muted).toBeUndefined()
    expect((await ourGroups('c2'))[0].muted).toBe(true)
  })
  it('他收藏的你說過的話，私聊和群聊一起，最近收藏的在前；別人收藏的不算', async () => {
    expect(await ourKept('c1')).toEqual([{ text: '[photo]', at: 1 }, { text: '还没', at: 2, group: '读书会' }])
    expect((await ourKept('c2')).map((k) => k.text)).toEqual(['还没'])
  })
  it('鎖屏列出你的最後一句和群裡別人的最後一句；自己說的不通知', async () => {
    expect((await noticesFrom('c1')).map((n) => [n.item, n.from, n.text])).toEqual([['us', '小雨', '[card] 一起听歌'], ['club', '读书会', '班长：[voice] 我在路上']])
    expect((await noticesFrom('c2')).map((n) => n.item)).toEqual(['us'])
  })
})
