// 播放頁的額外狀態：「一起聽」卡要不要開、這次一起聽的秒數。
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import type { MusicRepo } from '../data/repo'
import type { Together } from '../types'

export function usePlayerScreen() {
  const route = useRoute()
  const together = ref(route.query.together === '1')
  const info = shallowRef<Together>()
  const seconds = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  /** 第一次打開，或換了人：這次一起聽的時間重新算。 */
  async function meet(): Promise<void> {
    info.value = await (await loadRepo<MusicRepo>('music')).getTogether()
    seconds.value = info.value.sessionSeconds
  }
  async function open(): Promise<void> {
    if (!info.value) await meet()
    timer ??= setInterval(() => { seconds.value += 1 }, 1000)
  }

  watch(together, (on) => {
    if (on) void open()
  }, { immediate: true })
  onBeforeUnmount(() => clearInterval(timer))
  return { together, info, seconds, meet }
}
