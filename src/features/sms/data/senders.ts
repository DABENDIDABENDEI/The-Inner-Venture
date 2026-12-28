// 短信的另一頭是誰：角色，或通知號碼（baby机、小遊戲）。
import { getFeature, isUsable } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { CharacterSummary } from '@/core/identity'
import type { SmsThread } from '../types'

const PREFIX = 'notice-'
export const noticeId = (from: string): string => PREFIX + from
const noticeOf = (id: string): string | undefined => (id.startsWith(PREFIX) ? id.slice(PREFIX.length) : undefined)

/** 可以新建一段的號碼；沒有這位角色是 undefined。 */
export function senderOf(id: string, cards: CharacterSummary[]): Pick<SmsThread, 'id' | 'name' | 'seed'> | undefined {
  return noticeOf(id) ? { id, name: '', seed: 0 } : cards.find((c) => c.id === id)
}
/** 名字和頭像照現在的角色卡，通知號碼照功能的名稱和圖示。 */
export function faceOf({ id }: Pick<SmsThread, 'id'>, cards: CharacterSummary[]): Partial<SmsThread> {
  const from = noticeOf(id)
  if (from) {
    const feature = getFeature(from)
    return { name: i18n.global.t(feature?.name ?? 'sms.official'), notice: feature?.icon ?? 'bell', app: feature?.homeIcon && isUsable(from) ? from : undefined }
  }
  const card = cards.find((c) => c.id === id)
  return card ? { name: card.name, seed: card.seed, avatarId: card.avatarId } : {}
}
