// 來電和正在進行的通話。響的時候從上面滑下來一張卡；接起來後離開通話畫面，會縮成一個小小的時間，點一下回去。
import { shallowRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export interface CallCard {
  name: string; seed?: number; avatarId?: string
  /** 群通話：誰打來的。 */
  by?: string
  /** 正在響，等你接。 */
  ringing: boolean
  /** 接通的時間；還沒接通就沒有。 */
  since?: number
  /** 通話畫面在哪裡。 */
  to: RouteLocationRaw
  accept: () => void; decline: () => void
}
export const callCard = shallowRef<CallCard>()
export const showCall = (card?: CallCard): void => { callCard.value = card }
/** 分:秒，超過一小時才有時。 */
export function clockOf(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const two = (n: number): string => String(n).padStart(2, '0')
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60]
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`
}
