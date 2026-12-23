// 動靜：別人在你的動態下留言、回了你的話。只看現在這個身分的。
import type { SpaceComment, SpacePost } from '../types'

export interface News { post: SpacePost; comment: SpaceComment; kind: 'comment' | 'reply' }

const mine = (x: { author: string; personaId?: string }, me: string): boolean => x.author === 'me' && (!x.personaId || x.personaId === me)

/** posts 要先經過 asOf。新的在前。 */
export function newsFor(posts: SpacePost[], me: string, max = 40): News[] {
  const out: News[] = []
  for (const post of posts) {
    const own = mine(post, me)
    const said = new Set(post.comments.filter((c) => mine(c, me)).map((c) => c.id))
    for (const comment of post.comments) {
      if (mine(comment, me)) continue
      if (comment.replyTo && said.has(comment.replyTo)) out.push({ post, comment, kind: 'reply' })
      else if (own) out.push({ post, comment, kind: 'comment' })
    }
  }
  return out.sort((a, b) => (b.comment.at ?? 0) - (a.comment.at ?? 0)).slice(0, max)
}
export const isMine = mine

/** 你和他之間說過的話：他在你的動態留言，你在他的動態留言，或互相回過。 */
export function between(posts: SpacePost[], me: string, him: (x: { characterId?: string; passerId?: string }) => boolean, max = 3): { post: SpacePost; comment: SpaceComment }[] {
  const out = posts.flatMap((post) => {
    const to = (c: SpaceComment): SpaceComment | undefined => post.comments.find((x) => x.id === c.replyTo)
    return post.comments.filter((c) => {
      const target = to(c)
      if (him(c)) return target ? mine(target, me) : mine(post, me)
      return mine(c, me) && him(target ?? post)
    }).map((comment) => ({ post, comment }))
  })
  return out.sort((a, b) => (b.comment.at ?? 0) - (a.comment.at ?? 0)).slice(0, max)
}
