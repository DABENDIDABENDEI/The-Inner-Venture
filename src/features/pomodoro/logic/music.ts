// 選了歌單時，音樂跟著專注走：開始專注時播，暫停、休息或結束時停。沒選就不碰音樂。
import { computed, watch } from 'vue'
import { useJukebox } from '@/core/feature'
import { options } from './options'
import { timer } from './timer'

const focusing = computed(() => timer.running.value && timer.mode.value === 'focus')

export function watchMusic(): void {
  const box = computed(() => (options.value.music ? useJukebox().value : undefined))
  // 手機只准在使用者按下的當下出聲，所以不能等下一輪更新。
  watch([focusing, () => !!box.value], ([on, here], [was]) => {
    const { music } = options.value
    if (!here || !music) return
    if (on) void box.value?.resume(music.id)
    else if (was) box.value?.pause()
  }, { flush: 'sync' })
}
