// 他從別的功能帶東西來找你（寫好的日記、寄來的信）：不用再問一次 API，話是寫那樣東西時順便想好的。
import { emit, type AppEvents } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { newId } from '@/core/storage'
import { splitBubbles } from '@/core/talk'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import type { NewMessage } from '../types'
import { isBlocked } from './block'
import { answer, banner, viewing } from './engine'
import { settled } from './initiative'

export async function onTell({ characterId, text, share, notice }: AppEvents['companion:tell']): Promise<void> {
  const repo = isUsable('chat') ? await loadRepo<ChatRepo>('chat') : undefined
  const contact = (await repo?.latestWith(characterId))?.contact
  if (!repo || !contact || isBlocked(contact)) return isUsable('sms') ? emit('notice:new', notice) : showToast(notice.text)
  await settled(contact.id)
  const turn = newId()
  const said: NewMessage[] = splitBubbles(text, [contact.name]).slice(0, 3).map((line) => ({ from: 'them', text: line, turn, cue: true }))
  if (share) said.push({ from: 'them', text: '', turn, share, cue: true })
  if (!said.length) return
  const away = viewing.value !== contact.id
  await repo.add(contact.id, said, { unread: away ? said.length : 0 })
  if (away) banner(contact, said)
}

/** 別的功能在對話裡寫一行發生了什麼（收下紅包、誰搶到了）。ask：要他接著回話。 */
export async function onEvent({ chatId, event, ask }: AppEvents['chat:event']): Promise<void> {
  if (!isUsable('chat')) return
  const repo = await loadRepo<ChatRepo>('chat')
  if (!await repo.getContact(chatId)) return
  await repo.add(chatId, [event.by === 'me' ? { from: 'me', state: 'sent', text: '', event } : { from: 'them', text: '', who: event.by, event }])
  if (ask) await answer(chatId)
}
