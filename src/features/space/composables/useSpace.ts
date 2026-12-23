// 空間共用的資料存取。useRepoQuery 的資料是 shallowRef，所以每次都換一份新的列表，畫面才會更新。
import { computed } from 'vue'
import { loadRepo, useRepoQuery } from '@/core/feature'
import type { SpaceRepo } from '../data/repo'
import type { SpaceComment, SpacePost } from '../types'

export const spaceRepo = (): Promise<SpaceRepo> => loadRepo<SpaceRepo>('space')

export function useSpaceFeed() {
  const query = useRepoQuery('space', async (r: SpaceRepo) => ({ profile: await r.profile(), posts: await r.feed() }))
  const me = computed(() => query.data.value?.profile.me)

  function setPosts(fn: (posts: SpacePost[]) => SpacePost[]): void {
    if (query.data.value) query.data.value = { ...query.data.value, posts: fn(query.data.value.posts) }
  }
  const replace = (next: SpacePost): void => setPosts((list) => list.map((p) => (p.id === next.id ? next : p)))
  const addComment = (id: string, c: SpaceComment): void =>
    setPosts((list) => list.map((p) => (p.id === id ? { ...p, comments: [...p.comments, c] } : p)))

  async function like(id: string): Promise<void> {
    replace(await (await spaceRepo()).toggleLike(id))
  }
  /** 發出去之後，叫來看的人一個接一個留言（後面的看得到前面的）。 */
  async function publish(text: string, photos: number[], asks: string[]): Promise<void> {
    const r = await spaceRepo()
    const p = await r.publish(text, photos, asks)
    setPosts((list) => [p, ...list])
    void (async () => {
      for (const id of asks) {
        try { addComment(p.id, await r.awaitReply(p.id, id)) } catch (err) { console.warn('[space] reply failed', err) }
      }
    })()
  }
  return { ...query, me, like, publish, addComment }
}
