// 時間在走：還沒到的動態和留言先藏著，到了才出現；路人的喜歡慢慢變多。都是純函式，好測試。
import type { Crowd, SpaceComment, SpacePost } from '../types'

const MIN = 60_000
export const arrived = (x: { at?: number }, now: number): boolean => !x.at || x.at <= now

export function likesOf({ likes, crowd }: { likes: number; crowd?: Crowd }, now: number): number {
  if (!crowd) return likes
  const part = Math.min(1, Math.max(0, (now - crowd.from) / Math.max(1, crowd.over)))
  // 一開始多、後面慢慢少，比較像真的。
  return likes + Math.round(crowd.n * (1 - (1 - part) ** 2))
}

/** 這一刻看得到的樣子，新的在前（範例沒有時間，排最後、維持原順序）。 */
export function asOf(posts: SpacePost[], now: number): SpacePost[] {
  return posts
    .filter((p) => arrived(p, now))
    .map((p) => ({ ...p, likes: likesOf(p, now), comments: byTime(p.comments.filter((c) => arrived(c, now))) }))
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
}
const byTime = (list: SpaceComment[]): SpaceComment[] => [...list].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
export const pinnedFirst = (posts: SpacePost[]): SpacePost[] => [...posts].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))

/** 再過一下就會出現的留言是誰的：畫面上先顯示「正在寫」。 */
export function writingSoon(post: SpacePost | undefined, now: number, ahead = 12_000): string[] {
  const names = (post?.comments ?? []).filter((c) => c.at && c.at > now && c.at <= now + ahead).map((c) => c.who.name)
  return [...new Set(names)]
}

/** 路人留言的時間：第一則很快，後面越隔越久。 */
export function commentTimes(count: number, from: number, random = Math.random): number[] {
  let t = from
  return Array.from({ length: count }, (_, i) => {
    t += i === 0 ? 4_000 + random() * 8_000 : (0.5 + random()) * MIN * (1 + i * i)
    return Math.round(t)
  })
}

/** 一批路人動態的時間：前幾則馬上看得到，其餘接下來幾個小時陸續出現。 */
export function postTimes(count: number, now: number, random = Math.random): number[] {
  const ready = Math.min(count, Math.max(1, Math.ceil(count / 3)))
  const past = Array.from({ length: ready }, () => now - Math.round(random() * 25 * MIN)).sort((a, b) => b - a)
  let t = now
  const later = Array.from({ length: count - ready }, (_, i) => {
    t += (4 + random() * 12) * MIN * (1 + i * 0.7)
    return Math.round(t)
  })
  return [...past, ...later]
}

export interface Thread { root: SpaceComment; replies: { comment: SpaceComment; to?: string }[] }
/** 留言排成一串一串：回覆都放在最上面那句底下，只縮排一層。回的不是最上面那句時，才寫出回誰。 */
export function threadsOf(comments: SpaceComment[]): Thread[] {
  const byId = new Map(comments.map((c) => [c.id, c]))
  const threads = new Map<string, Thread>()
  const rootOf = (c: SpaceComment, seen = new Set<string>()): SpaceComment => {
    const up = c.replyTo && !seen.has(c.id) ? byId.get(c.replyTo) : undefined
    return up ? rootOf(up, seen.add(c.id)) : c
  }
  for (const c of comments) if (rootOf(c) === c) threads.set(c.id, { root: c, replies: [] })
  for (const c of comments) {
    const root = rootOf(c)
    if (root !== c) threads.get(root.id)?.replies.push({ comment: c, to: c.replyTo === root.id ? undefined : byId.get(c.replyTo!)?.who.name })
  }
  return [...threads.values()]
}
