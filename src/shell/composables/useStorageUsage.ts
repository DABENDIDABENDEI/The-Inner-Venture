// 這個瀏覽器給 baby機 用了多少空間。瀏覽器的估計不含 localStorage，所以加上設定佔的大小。
import { computed, onMounted, ref } from 'vue'
import { settingSizes } from '@/core/storage'
import { formatBytes } from '../backup/backupFile'

export function useStorageUsage() {
  const browser = ref<number | null>(null)
  const quotaBytes = ref<number | null>(null)
  const settings = ref(Object.values(settingSizes()).reduce((a, b) => a + b, 0))
  onMounted(async () => {
    try {
      const est = await navigator.storage?.estimate?.()
      browser.value = est?.usage ?? null
      quotaBytes.value = est?.quota || null
    } catch {
      browser.value = null
    }
  })
  const bytes = computed(() => (browser.value ?? 0) + settings.value)
  const used = computed(() => formatBytes(bytes.value))
  const quota = computed(() => (quotaBytes.value ? formatBytes(quotaBytes.value) : ''))
  /** 用了幾 %；不知道容量時是 null。 */
  const percent = computed(() => (quotaBytes.value ? Math.min(100, Math.round((bytes.value / quotaBytes.value) * 1000) / 10) : null))
  return { used, quota, percent }
}
