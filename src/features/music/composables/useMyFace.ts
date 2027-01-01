// 音樂裡「我」的頭像：在「我的身分」放了頭像就用那一張，沒放才用網易雲的，都沒有就用漸層。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import type { MusicProfile } from '../types'

export function useMyFace(profile: () => MusicProfile | null | undefined) {
  const own = useAssetUrl(() => profile()?.avatarId)
  return computed(() => ({ cover: profile()?.seed ?? 7, pic: own.value || profile()?.pic }))
}
