// 通知號碼：更新通知，和其他功能發來的（例如小遊戲）。只能看，不能回。
import { isUsable } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { NEWS } from '../data/news'
import { noticeId } from '../data/senders'
import { receive } from './engine'

const SEEN = 'sms.news'

export async function notify(from: string, text: string): Promise<void> {
  if (isUsable('sms')) await receive(noticeId(from), [text])
}
/** 上次之後新增的；沒收過就只有最後一則。 */
export const unseen = (all: readonly string[], seen: string): string[] => (all.includes(seen) ? all.slice(all.indexOf(seen) + 1) : all.slice(-1))

export async function deliverNews(): Promise<void> {
  if (!isUsable('sms')) return
  const fresh = unseen(NEWS, readSetting(SEEN, ''))
  if (!fresh.length) return
  writeSetting(SEEN, NEWS.at(-1))
  for (const id of fresh) await notify('app', i18n.global.t(`sms.news.${id}`))
}
