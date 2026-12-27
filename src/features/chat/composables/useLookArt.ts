// 自訂頭像框和氣泡的圖。在畫面最外層讀一次，每一列訊息共用。
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'
import { useAssetUrl } from '@/core/assets'
import type { ChatLook, Side } from '../looks'

export type LookArt = Record<Side, { bubble: string; frame: string }>
const KEY: InjectionKey<ComputedRef<LookArt>> = Symbol('chat-look-art')

export function provideLookArt(look: () => ChatLook | undefined): void {
  const url = (side: Side) => ({ bubble: useAssetUrl(() => look()?.myBubble?.[side]?.imageId), frame: useAssetUrl(() => look()?.myFrame?.[side]?.imageId) })
  const me = url('me')
  const him = url('him')
  provide(KEY, computed(() => ({
    me: { bubble: me.bubble.value, frame: me.frame.value },
    him: { bubble: him.bubble.value, frame: him.frame.value },
  })))
}
export const useLookArt = (): ComputedRef<LookArt> | undefined => inject(KEY, undefined)
