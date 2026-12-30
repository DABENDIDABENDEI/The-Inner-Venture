// 還沒看的對話，一段一則。拉黑的不算。
import { loadRepo, type InboxItem } from '@/core/feature'
import type { ChatRepo } from './data/repo'
import { isBlocked } from './logic/block'
import { whoIs } from './logic/group'
import { lastLine } from './logic/lastLine'

export async function inbox(): Promise<InboxItem[]> {
  const list = await (await loadRepo<ChatRepo>('chat')).listThreads()
  return list.filter((x) => x.unread && x.last && !isBlocked(x.contact)).map((x) => {
    const face = (x.contact.members && whoIs(x.contact, x.last!.who)) || x.contact
    return { id: x.contact.id, name: x.contact.name, seed: face.seed, avatarId: face.avatarId, text: lastLine(x), at: x.last!.at, count: x.unread, link: { feature: 'chat', screen: 'room', query: { id: x.contact.id } } }
  })
}
