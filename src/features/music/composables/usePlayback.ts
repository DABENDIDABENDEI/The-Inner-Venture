// 畫面用的播放狀態和按鈕。真正的播放在 player/。
import { computed } from 'vue'
import type { Track } from '../types'
import { currentLine, progressOf } from '../logic/text'
import { player, restore } from '../player'
import { length, loading, lyrics, lyricState, playing, position, queue, track, trial } from '../player/state'

/** 正在播的歌；暫停或沒在聽時沒有。 */
export const nowListening = (): Track | undefined => (playing.value ? track.value : undefined)

const lineIndex = computed(() => currentLine(lyrics.value, position.value))
const line = computed(() => (lyrics.value[lineIndex.value]?.at <= position.value ? lyrics.value[lineIndex.value].text : ''))
/** 按鈕要顯示成「暫停」：正在播，或正在載入準備播。 */
const active = computed(() => playing.value || loading.value)
const progress = computed(() => progressOf(position.value, length.value))

export function usePlayback() {
  void restore()
  return {
    track, queue, playing, active, loading, position, duration: length, trial, lyrics, lyricState, lineIndex, line, progress,
    seekTo: (ratio: number): void => player.seek(ratio * length.value),
    ...player,
  }
}
