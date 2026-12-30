// 還沒看的短信，一個號碼一則。
import { loadRepo, type InboxItem } from '@/core/feature'
import type { SmsRepo } from './data/repo'

export async function inbox(): Promise<InboxItem[]> {
  const list = await (await loadRepo<SmsRepo>('sms')).listThreads()
  return list.filter((x) => x.unread && !x.blockedAt).map((x) => ({ id: x.id, name: x.name, ...(x.notice ? {} : { seed: x.seed, avatarId: x.avatarId }), text: x.last, at: x.at, count: x.unread, link: { feature: 'sms', screen: 'thread', query: { id: x.id } } }))
}
