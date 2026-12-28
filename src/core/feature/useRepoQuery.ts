// 畫面拿資料的標準方式：自動處理載入中、出錯、重試。
import { hasInjectionContext, inject, onMounted, ref, shallowRef, watch, type InjectionKey, type Ref } from 'vue'
import { loadRepo } from './dataMode'

/** 一直留著、不會重新建立的畫面（主畫面）用它通知裡面的組件重讀資料：數字一變就重讀。 */
export const refreshKey: InjectionKey<Ref<number>> = Symbol('refresh')

export function useRepoQuery<R, T>(featureId: string, query: (repo: R) => Promise<T>) {
  const data = shallowRef<T>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  let latest = 0

  /** quiet：已經有資料時在背後重讀，不顯示載入中；讀不到就留著原本的。 */
  async function run(quiet = false): Promise<void> {
    const id = ++latest
    if (!quiet) {
      loading.value = true
      error.value = null
    }
    try {
      const next = await query(await loadRepo<R>(featureId))
      if (id === latest) data.value = next
    } catch (err) {
      if (id === latest && !quiet) error.value = err
      console.error(`[${featureId}] query failed`, err)
    } finally {
      if (id === latest) loading.value = false
    }
  }

  onMounted(() => run())
  const visits = hasInjectionContext() ? inject(refreshKey, null) : null
  if (visits) watch(visits, () => run(data.value !== undefined && !error.value))
  /** refresh：東西變了，在背後重讀，畫面不閃。 */
  return { data, loading, error, reload: () => run(), refresh: () => run(data.value !== undefined && !error.value) }
}
