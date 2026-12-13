// 畫面拿資料的標準方式：自動處理載入中、出錯、重試。
import { ref, shallowRef, onMounted } from 'vue'
import { loadRepo } from './dataMode'

export function useRepoQuery<R, T>(featureId: string, query: (repo: R) => Promise<T>) {
  const data = shallowRef<T>()
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function run(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      data.value = await query(await loadRepo<R>(featureId))
    } catch (err) {
      error.value = err
      console.error(`[${featureId}] query failed`, err)
    } finally {
      loading.value = false
    }
  }

  onMounted(run)
  return { data, loading, error, reload: run }
}
