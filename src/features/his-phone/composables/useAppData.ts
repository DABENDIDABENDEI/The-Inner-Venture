// 一個 App 裡的內容。清單和點進去的那一頁是兩個畫面，記著上次讀到的，來回時不會閃。
import { onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { on } from '@/core/events'
import { busy, phoneRepo } from '../logic/refresh'
import type { HisAppData, HisAppId } from '../types'

const kept = new Map<string, HisAppData[HisAppId]>()
export function useAppData(owner: string, app: HisAppId) {
  const key = `${owner}/${app}`
  const data = shallowRef<HisAppData[HisAppId] | undefined>(kept.get(key))
  const loading = ref(!data.value)
  const error = ref<unknown>(null)
  async function load(): Promise<void> {
    error.value = null
    try {
      const repo = await phoneRepo()
      // 看過了要和內容一起記好，馬上退回桌面時圓點才不會還在。
      const [found] = await Promise.all([repo.app(owner, app), repo.looked(owner, app)])
      data.value = found
      kept.set(key, found)
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  watch(() => busy[owner], (now, before) => { if (before && !now) void load() })
  onMounted(() => { if (owner) void load() })
  // 看著的時候聊天有新訊息（例如群裡有人說話），這裡也跟著出現。
  onUnmounted(on('chat:changed', () => { if (owner && data.value) void load() }))
  onUnmounted(on('wallet:changed', () => { if (owner && data.value && app === 'wallet') void load() }))
  return { data, loading, error, load }
}
