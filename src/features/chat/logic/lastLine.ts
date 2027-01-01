// 一段對話的最後一句，寫成一行：列表和鎖屏的通知都用這個。
import { i18n, labeled } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import type { ChatThread } from '../types'
import { isBlocked } from './block'
import { whoIs } from './group'
import { stickerTag } from './sticker'

export function lastLine({ contact, last }: ChatThread): string {
  const t = (key: string): string => i18n.global.t(`chat.${key}`)
  const who = contact.members && whoIs(contact, last?.who)
  const kind = last?.call ? t('call.tag') : last?.voice ? t('voice.tag') : last?.sticker !== undefined ? stickerTag(last.sticker) : last?.image ? t('image') : ''
  if (who && last) return labeled(callMember(who), `${kind}${last.text}`)
  return [isBlocked(contact) ? t('block.tag') : '', kind, last?.text].filter(Boolean).join(' ') || t('noMessages')
}
