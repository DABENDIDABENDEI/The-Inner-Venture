// 搜尋頁的狀態：關鍵字（停打半秒才查，公開音源有次數限制）、分類、結果、最近搜尋。
import { computed, ref, shallowRef, watch } from 'vue'
import { loadRepo } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import { useKept } from '@/ui'
import type { MusicRepo } from '../data/repo'
import { usesServer } from '../data/settings'
import type { SearchCat, SearchResult } from '../types'

const WAIT = 500
const KEY = 'music.searches'
const LONGEST = 10

function useRecent() {
  const recent = ref<string[]>(readSetting(KEY, []))
  const set = (next: string[]): void => {
    recent.value = next
    writeSetting(KEY, next)
  }
  return { recent, push: (q: string): void => set([q, ...recent.value.filter((x) => x !== q)].slice(0, LONGEST)), forget: (): void => set([]) }
}

export function useMusicSearch(initial: string) {
  const query = useKept('query', initial)
  const cat = useKept<SearchCat>('cat', 'all')
  const cats = computed<SearchCat[]>(() => (usesServer.value ? ['all', 'songs', 'playlists', 'albums', 'artists', 'together'] : ['all', 'songs', 'playlists', 'together']))
  const result = shallowRef<SearchResult>()
  const { recent, push, forget } = useRecent()
  const loading = ref(false)
  const error = ref<unknown>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let latest = 0

  async function run(): Promise<void> {
    clearTimeout(timer)
    const id = ++latest
    const q = query.value.trim()
    error.value = null
    if (!q) {
      result.value = undefined
      loading.value = false
      return
    }
    loading.value = true
    try {
      const found = await (await loadRepo<MusicRepo>('music')).search(q, cat.value)
      if (id !== latest) return
      result.value = found
    } catch (err) {
      if (id !== latest) return
      result.value = undefined
      error.value = err
    }
    if (id === latest) loading.value = false
  }
  /** 真的用到結果才記下來，打到一半的字不記。 */
  const remember = (): void => { if (query.value.trim()) push(query.value.trim()) }

  watch(query, () => {
    clearTimeout(timer)
    loading.value = !!query.value.trim()
    timer = setTimeout(run, query.value.trim() ? WAIT : 0)
  })
  watch(cat, () => {
    result.value = undefined
    void run()
  })
  void run()
  return { query, cat, cats, result, recent, loading, error, run, remember, forget }
}
