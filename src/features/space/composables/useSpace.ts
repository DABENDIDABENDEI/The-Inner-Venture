// 空間畫面共用的資料：時間會走（還沒到的動態和留言到了就出現），有變動就安靜地重讀。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { on } from '@/core/events'
import { loadRepo, useRepoQuery } from '@/core/feature'
import type { SpaceRepo } from '../data/repo'
import { asOf, writingSoon } from '../logic/flow'
import { busy } from '../logic/life'
import type { SpacePost } from '../types'

const TICK = 4_000
const read = async (r: SpaceRepo) => {
  const [home, posts, passers] = await Promise.all([r.home(), r.feed(), r.passers()])
  return { home, posts, passers }
}

export function useSpace() {
  const query = useRepoQuery('space', read)
  const now = ref(Date.now())
  const all = computed<SpacePost[]>(() => query.data.value?.posts ?? [])
  const posts = computed(() => asOf(all.value, now.value))
  const home = computed(() => query.data.value?.home)
  const passers = computed(() => query.data.value?.passers ?? [])

  async function refresh(): Promise<void> {
    try {
      query.data.value = await read(await loadRepo<SpaceRepo>('space'))
      now.value = Date.now()
    } catch (err) { console.warn('[space] refresh failed', err) }
  }
  const off = on('space:changed', () => { if (!query.loading.value) void refresh() })
  let timer = 0
  onMounted(() => { timer = window.setInterval(() => { now.value = Date.now() }, TICK) })
  onUnmounted(() => { off(); clearInterval(timer) })

  /** 這則動態下正在寫的人：真的在寫的，和馬上就到的。 */
  const writers = (id: string): string[] => [...new Set([...(busy.writing[id] ?? []), ...writingSoon(all.value.find((p) => p.id === id), now.value)])]
  return { ...query, refresh, now, all, posts, home, passers, writers }
}
export type Space = ReturnType<typeof useSpace>
