// 播放狀態，整個功能共用一份：清單、播到哪裡、是不是正在播。
import { computed, ref, shallowRef } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import type { LyricLine, Queue } from '../types'
import { EMPTY } from '../logic/queue'

export const queue = shallowRef<Queue>(EMPTY)
export const track = computed(() => queue.value.tracks[queue.value.index])
export const playing = ref(false)
/** 正在拿網址或緩衝。 */
export const loading = ref(false)
export const position = ref(0)
export const length = ref(0)
/** 只有一小段試聽。 */
export const trial = ref(false)
export const lyrics = ref<LyricLine[]>([])
export const lyricState = ref<'loading' | 'ready' | 'none'>('none')

/** 停在哪一首的哪裡：關掉再開也接得上。只屬於這台裝置。 */
export function savePlace(): void {
  if (track.value) writeSetting('music.at', { id: track.value.id, at: Math.floor(position.value) })
}
export function savedPlace(id: string | undefined): number {
  const { id: was, at } = readSetting<{ id: string; at: number }>('music.at', { id: '', at: 0 })
  return id && was === id ? at : 0
}
