// 空間共用的資料存取。useRepoQuery 的資料是 shallowRef，所以每次都換一份新的列表，畫面才會更新。
import { computed } from 'vue'
import { aiReady } from '@/core/ai'
import { loadRepo, useRepoQuery } from '@/core/feature'
import type { SpaceRepo } from '../data/repo'
import type { SpaceComment, SpacePost } from '../types'

export const spaceRepo = (): Promise<SpaceRepo> => loadRepo<SpaceRepo>('space')

export function useSpaceFeed() {
  const query = useRepoQuery('space', async (r: SpaceRepo) => ({ profile: await r.profile(), posts: await r.feed() }))
  const people = computed(() => (query.data.value ? { him: query.data.value.profile.him, me: query.data.value.profile.me } : undefined))

  function setPosts(fn: (posts: SpacePost[]) => SpacePost[]): void {
    if (query.data.value) query.data.value = { ...query.data.value, posts: fn(query.data.value.posts) }
  }
  const replace = (next: SpacePost): void => setPosts((list) => list.map((p) => (p.id === next.id ? next : p)))
  const addComment = (id: string, c: SpaceComment): void =>
    setPosts((list) => list.map((p) => (p.id === id ? { ...p, comments: [...p.comments, c] } : p)))

  async function like(id: string): Promise<void> {
    replace(await (await spaceRepo()).toggleLike(id))
  }
  async function publish(text: string, photos: number[]): Promise<void> {
    const r = await spaceRepo()
    const p = await r.publish(text, photos)
    setPosts((list) => [p, ...list])
    // 設定了 API 的話，主要的他過一會兒會來留言。
    if (aiReady.value) r.awaitReply(p.id).then((c) => addComment(p.id, c)).catch((err: unknown) => console.warn('[space] reply failed', err))
  }
  return { ...query, people, like, publish, addComment }
}
