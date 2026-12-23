import { describe, expect, it } from 'vitest'
import { asOf, commentTimes, likesOf, pinnedFirst, postTimes, threadsOf, writingSoon } from '../logic/flow'
import type { SpaceComment, SpacePost } from '../types'

const NOW = 1_000_000_000
const who = { name: '小林', seed: 1 }
const comment = (id: string, at?: number, name = '小林'): SpaceComment => ({ id, author: 'him', text: id, time: '', at, who: { ...who, name } })
const post = (id: string, more: Partial<SpacePost> = {}): SpacePost => ({ id, author: 'him', text: id, time: '', photos: [], likes: 0, liked: false, comments: [], who, ...more })

describe('空間的時間', () => {
  it('還沒到的動態和留言先不出現，新的在前，範例排最後', () => {
    const shown = asOf([
      post('sample'), post('old', { at: NOW - 100 }), post('later', { at: NOW + 1 }),
      post('new', { at: NOW, comments: [comment('b', NOW - 1), comment('a', NOW - 9), comment('c', NOW + 60_000)] }),
    ], NOW)
    expect(shown.map((p) => p.id)).toEqual(['new', 'old', 'sample'])
    expect(shown[0].comments.map((c) => c.id)).toEqual(['a', 'b'])
  })
  it('路人的喜歡慢慢變多，到了就停', () => {
    const p = { likes: 2, crowd: { n: 10, from: NOW, over: 1000 } }
    expect(likesOf(p, NOW - 5)).toBe(2)
    expect(likesOf(p, NOW + 500)).toBeGreaterThan(2)
    expect(likesOf(p, NOW + 500)).toBeLessThan(12)
    expect(likesOf(p, NOW + 99_999)).toBe(12)
    expect(likesOf({ likes: 3 }, NOW)).toBe(3)
  })
  it('快到的留言先顯示正在寫，一個人只出現一次', () => {
    const p = post('p', { comments: [comment('a', NOW - 1, '甲'), comment('b', NOW + 5_000, '乙'), comment('c', NOW + 6_000, '乙'), comment('d', NOW + 60_000, '丙')] })
    expect(writingSoon(p, NOW)).toEqual(['乙'])
    expect(writingSoon(undefined, NOW)).toEqual([])
  })
  it('留言的時間往後排，第一則十二秒內就到', () => {
    for (const r of [0, 0.5, 0.999]) {
      const times = commentTimes(4, NOW, () => r)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(new Set(times).size).toBe(4)
      expect(times[0] - NOW).toBeLessThanOrEqual(12_000)
    }
  })
  it('一批動態有的馬上看得到，有的之後才來', () => {
    const times = postTimes(6, NOW, () => 0.5)
    expect(times.filter((t) => t <= NOW)).toHaveLength(2)
    expect(times.filter((t) => t > NOW)).toHaveLength(4)
    expect(postTimes(1, NOW)[0]).toBeLessThanOrEqual(NOW)
  })
  it('置頂的在最前面，其他順序不變', () => {
    expect(pinnedFirst([post('a'), post('b', { pinned: true }), post('c')]).map((p) => p.id)).toEqual(['b', 'a', 'c'])
  })
  it('回覆都收在同一串底下，回的不是最上面那句時寫出回誰', () => {
    const reply = (id: string, to: string, name: string): SpaceComment => ({ ...comment(id, 1, name), replyTo: to })
    const threads = threadsOf([comment('a', 1, '甲'), reply('b', 'a', '乙'), comment('c', 1, '丙'), reply('d', 'b', '丁'), reply('e', 'gone', '戊')])
    expect(threads.map((x) => [x.root.id, x.replies.map((r) => [r.comment.id, r.to])])).toEqual([
      ['a', [['b', undefined], ['d', '乙']]], ['c', []], ['e', []],
    ])
  })
  it('互相回來回去的壞資料不會卡住，也不會不見', () => {
    const loop = [{ ...comment('a'), replyTo: 'b' }, { ...comment('b'), replyTo: 'a' }]
    expect(threadsOf(loop).flatMap((x) => [x.root, ...x.replies.map((r) => r.comment)])).toHaveLength(2)
  })
})
