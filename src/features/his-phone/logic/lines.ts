// 一則訊息寫成一行：聊天列表和鎖屏的通知用。
import { i18n, labeled } from '@/core/i18n'
import type { ChatLine } from '../types'

export function lineText({ kind, text, gone, by }: ChatLine): string {
  if (gone) return i18n.global.t('his-phone.chats.recalled')
  const said = [kind ? i18n.global.t(`his-phone.chats.kinds.${kind}`) : '', text].filter(Boolean).join(' ')
  return by ? labeled(by.name, said) : said
}
