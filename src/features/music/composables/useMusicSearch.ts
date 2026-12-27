// 搜尋頁的狀態：關鍵字（停打 250ms 才查）、分類、結果。
import { ref, shallowRef, watch } from 'vue'
import { loadRepo } from '@/core/feature'
import { useKept } from '@/ui'
import type { MusicRepo } from '../data/repo'
import type { SearchCat, SearchResult } from '../types'

export function useMusicSearch(initial: string) {
  const query = useKept('query', initial)
  const cat = useKept<SearchCat>('cat', 'all')
  const result = shallowRef<SearchResult>()
  const recent = ref<string[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function run(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const repo = await loadRepo<MusicRepo>('music')
      if (!recent.value.length) recent.value = await repo.listRecentSearches()
      result.value = await repo.search(query.value)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  async function toggleFav(id: string): Promise<void> {
    const r = result.value
    const tr = r?.tracks.find((x) => x.id === id)
    if (!r || !tr) return
    result.value = { ...r, tracks: r.tracks.map((x) => (x.id === id ? { ...x, faved: !x.faved } : x)) }
    await (await loadRepo<MusicRepo>('music')).setFaved(id, !tr.faved)
  }

  watch(query, () => {
    clearTimeout(timer)
    timer = setTimeout(run, 250)
  })
  void run()
  return { query, cat, result, recent, loading, error, reload: run, toggleFav }
}
