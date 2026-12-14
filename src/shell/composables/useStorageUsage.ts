// 這個瀏覽器給 baby機 用了多少空間（照片、設定、之後的聊天紀錄）。瀏覽器不支援時是空字串。
import { onMounted, ref } from 'vue'

function size(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function useStorageUsage() {
  const used = ref('')
  onMounted(async () => {
    try {
      const est = await navigator.storage?.estimate?.()
      if (est?.usage !== undefined) used.value = size(est.usage)
    } catch {
      used.value = ''
    }
  })
  return used
}
