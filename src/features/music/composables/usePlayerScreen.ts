// 播放頁的「一起聽」：卡片開關、和誰、這次多久。打開卡片就開始，按「結束」才停。
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import type { MusicRepo } from '../data/repo'
import { session } from '../player/together'
import type { Together } from '../types'

export function usePlayerScreen() {
  const together = ref(useRoute().query.together === '1')
  const info = shallowRef<Together>()
  let gone = false
  onBeforeUnmount(() => { gone = true })

  /** 第一次打開，或換了人：重新讀一起聽過多久，這次的時間從零開始。 */
  async function meet(): Promise<void> {
    const next = await (await loadRepo<MusicRepo>('music')).together()
    if (gone) return
    // 還在同一次裡：之前的總時間要扣掉這次已經存進去的。
    const same = next.partner && session.partner.value === next.partner.id
    info.value = same ? { ...next, minutes: Math.max(0, next.minutes - Math.floor(session.seconds.value / 60)) } : next
    if (next.partner) await session.start(next.partner.id)
  }
  async function end(): Promise<void> {
    together.value = false
    await session.stop()
    info.value = undefined
  }
  watch(together, (on) => { if (on && !info.value) void meet() }, { immediate: true })
  return { together, info, seconds: session.seconds, active: session.partner, meet, end }
}
