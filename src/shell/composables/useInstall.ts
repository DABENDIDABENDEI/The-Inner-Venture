// 現在可以怎麼加到主畫面。
import { onUnmounted, ref, type Ref } from 'vue'
import { platform, type InstallWay } from '@/core/platform'

export function useInstall(): Ref<InstallWay> {
  const way = ref(platform.installWay())
  onUnmounted(platform.onInstallChange(() => { way.value = platform.installWay() }))
  return way
}
