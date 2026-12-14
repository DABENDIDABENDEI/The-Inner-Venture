import { computed, shallowRef, ref, onMounted } from 'vue'
import { mockMode } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import type { ApiProfile, SettingsRepo } from '../data/settingsRepo'

/** 目前使用哪一組 API 配置（存在本機）。 */
export const activeApiId = ref<string>(readSetting('api.active', ''))
export function setActiveApi(id: string): void {
  activeApiId.value = id
  writeSetting('api.active', id)
}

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
  /** 沒選過時用第一組。 */
  const active = computed(() => data.value?.find((p) => p.id === activeApiId.value) ?? data.value?.[0])
  onMounted(reload)
  return { data, loading, error, reload, active }
}
