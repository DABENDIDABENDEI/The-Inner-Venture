import { shallowRef, ref, onMounted } from 'vue'
import { mockMode } from '@/core/feature'
import type { ApiProfile, SettingsRepo } from '../data/settingsRepo'

/** 外殼自己的資料也走資料介面；真的版本還沒寫時一律用假資料。 */
export function useApiProfiles() {
  const data = shallowRef<ApiProfile[]>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  async function reload(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      void mockMode.value
      const repo = (await import('../data/settingsMock')).default as SettingsRepo
      data.value = await repo.listApiProfiles()
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }
  onMounted(reload)
  return { data, loading, error, reload }
}
