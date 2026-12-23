import { describe, expect, it } from 'vitest'
import { between, newsFor } from '../logic/news'
import type { SpaceComment, SpacePost } from '../types'

const who = { name: '', seed: 0 }
const c = (id: string, by: Partial<SpaceComment>): SpaceComment => ({ id, author: 'passer', text: id, time: '', at: Number(id.slice(1)), who, ...by })
const p = (id: string, by: Partial<SpacePost>): SpacePost => ({ id, author: 'me', text: '', time: '', photos: [], likes: 0, liked: false, comments: [], who, ...by })
const posts = [
  p('mine', { personaId: 'u1', comments: [c('c1', { author: 'him', characterId: 'c1' }), c('c2', { author: 'me', personaId: 'u1' }), c('c5', { passerId: 'n1', replyTo: 'c2' })] }),
  p('other me', { personaId: 'u2', comments: [c('c3', { passerId: 'n1' })] }),
  p('his', { author: 'him', characterId: 'c1', comments: [c('c4', { author: 'me', personaId: 'u1' }), c('c6', { author: 'him', characterId: 'c1', replyTo: 'c4' }), c('c7', { passerId: 'n2' })] }),
]

describe('動靜', () => {
  it('只有現在這個身分的：別人在我的動態留言，和別處回我的', () => {
    expect(newsFor(posts, 'u1').map((n) => [n.comment.id, n.kind])).toEqual([['c6', 'reply'], ['c5', 'reply'], ['c1', 'comment']])
    expect(newsFor(posts, 'u2').map((n) => n.comment.id)).toEqual(['c3'])
  })
  it('兩個人之間說過的話', () => {
    expect(between(posts, 'u1', (x) => x.characterId === 'c1').map((x) => x.comment.id)).toEqual(['c6', 'c4', 'c1'])
    expect(between(posts, 'u1', (x) => x.passerId === 'n1').map((x) => x.comment.id)).toEqual(['c5'])
  })
})
