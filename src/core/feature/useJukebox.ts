// 拿到會放音樂的那個功能；沒有安裝、關掉了就是 undefined。
import { computed, shallowRef, type ComputedRef } from 'vue'
import { installed, isUsable } from './registry'
import type { Jukebox } from './types'

const box = shallowRef<Jukebox>()
const owner = computed(() => installed.value.find((f) => f.jukebox && isUsable(f.id)))
const usable = computed(() => (owner.value ? box.value : undefined))
let loading: Promise<void> | undefined

export function useJukebox(): ComputedRef<Jukebox | undefined> {
  loading ??= owner.value?.jukebox?.().then((m) => { box.value = m.default }).catch((err: unknown) => {
    loading = undefined
    console.warn('[feature] jukebox failed', err)
  })
  return usable
}
