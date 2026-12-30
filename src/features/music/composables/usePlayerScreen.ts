// 播放頁的「一起聽」：卡片開關、和誰、這次多久。打開卡片就開始，按「結束」才停。
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { loadRepo } from '@/core/feature'
import type { MusicRepo } from '../data/repo'
import { player } from '../player'
import { loading, playing, track } from '../player/state'
import { session } from '../player/together'
import type { Together } from '../types'

export function usePlayerScreen() {
  const { query } = useRoute()
  /** 從聊天的邀請進來（?with=角色）：順便開始播。還沒有歌時先不打開卡片，讓使用者選歌。 */
  const invited = !!query.with
  const together = ref(query.together === '1' && (!invited || !!(track.value || query.song)))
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
  /** 沒指定歌：接著上次的播，沒有就從最近聽過的開始。 */
  async function resume(): Promise<void> {
    if (query.song || playing.value || loading.value) return
    if (track.value) return player.toggle()
    const recent = await (await loadRepo<MusicRepo>('music')).heard()
    if (gone || !recent.length) return
    player.playFrom(recent, recent[0].id)
    together.value = true
  }
  if (invited) void resume()
  if (query.together === '1') void meet()
  watch(together, (on) => { if (on && !info.value) void meet() })
  return { together, info, seconds: session.seconds, active: session.partner, meet, end }
}
