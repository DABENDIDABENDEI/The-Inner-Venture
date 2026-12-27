// 現在在哪裡：桌面（含鎖屏）、聊天、其他 App。每個地方可以用不同的套組。
import { computed, type ComputedRef } from 'vue'
import { useRoute } from 'vue-router'
import type { PackPlace } from '../packs/packs'
import { locked } from './useLock'

export function usePlace(): ComputedRef<PackPlace> {
  const route = useRoute()
  return computed(() => {
    // 還沒有名字是剛打開、第一頁還在載入。
    if (locked.value || route.name === 'home' || !route.name) return 'home'
    return route.name === 'feature' && route.params.feature === 'chat' ? 'chat' : 'apps'
  })
}
