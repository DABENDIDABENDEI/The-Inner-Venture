// 正在進行的通話。同時只有一通；放在畫面外面，離開通話畫面也會繼續。
import { shallowRef, triggerRef } from 'vue'
import type { TalkCall } from '@/core/feature'
import type { ChatContact, NewMessage } from '../../types'
import type { Seat } from './seats'

/** dialing 你打過去在響；ringing 他打來在響；talking 接通了；over 剛結束，畫面還沒收。 */
export type Phase = 'dialing' | 'ringing' | 'talking' | 'over'
/** who：群通話裡是誰說的。 */
export interface Line { me?: boolean; who?: string; text: string }
export interface CallNow {
  chatId: string
  contact: ChatContact
  /** 你怎麼稱呼（對方怎麼叫你）。 */
  user: string
  by: 'me' | 'him'
  phase: Phase
  /** 接通的時間。 */
  since?: number
  lines: Line[]
  /** 他現在在想怎麼說、正在說、或在聽你說。 */
  mood: 'listening' | 'thinking' | 'speaking'
  /** 你正在說的，還沒說完。 */
  hearing: string
  /** 你關了麥克風；你關了他的聲音，只看字幕。 */
  mute: boolean
  silent: boolean
  /** 他講電話時順手做的事，和傳給你的東西。 */
  did: string[]
  extras: NewMessage[]
  ended?: TalkCall['state']
  /** 他沒接時傳來的那句話。 */
  excuse?: string
  /** 沒辦法說話的原因（API 出錯）。 */
  failure?: string
  /** 他打來時想好的第一句話；約好的電話只有原因。 */
  opening?: string
  why?: string
  /** 群通話才有：每位成員接了沒。speaker 是正在說話的，caller 是打來的那位。 */
  seats?: Seat[]
  speaker?: string
  caller?: string
}
export const now = shallowRef<CallNow>()
/** 改一點就通知畫面。 */
export function patch(change: Partial<CallNow>): void {
  if (!now.value) return
  Object.assign(now.value, change)
  triggerRef(now)
}
/** 某位成員接起來、沒接或先走了。換一份新的，畫面才知道變了。 */
export function seat(who: string | undefined, state: Seat['state']): void {
  const seats = now.value?.seats
  if (seats?.some((s) => s.id === who && s.state !== state)) patch({ seats: seats.map((s) => (s.id === who ? { ...s, state } : s)) })
}
export const talkingWith = (chatId: string): boolean => now.value?.chatId === chatId && now.value.phase !== 'over'
