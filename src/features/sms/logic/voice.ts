// 角色在短信裡說什麼。人設、世界書、記憶和聊天用同一份，另外帶上你們最近在聊天裡說的話；沒有設定 API 時用示範句子。
import { AiError, aiReady } from '@/core/ai'
import { isUsable, loadRepo, type ChatLinkContext } from '@/core/feature'
import { formatDateTime } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { knownTags, parseReply, runActions } from '@/core/links'
import { askReply, contextFor, type PromptThread } from '@/core/prompt'
import { splitBubbles } from '@/core/talk'
import { wording } from '@/core/wording'
import { chosenMe } from './me'
import { SAMPLE_SHUT, sampleReply } from '../data/samples'
import type { SmsDetail, SmsMessage } from '../types'

/** reply：回你的短信；first：自己想到要發；shut：在對話裡被拉黑，改發短信；blocked：號碼也被拉黑。 */
export type Why = 'reply' | 'first' | 'shut' | 'blocked'
const TASKS: Record<Why, string> = { reply: 'sms.ai.reply', first: 'sms.ai.first', shut: 'sms.ai.shut', blocked: 'sms.ai.blocked' }
const RECENT = 8
const LONG = 100

export const clip = (text: string, max = LONG): string => (text.length > max ? `${text.slice(0, max)}…` : text)
/** 他寫的一段話拆成幾則短信。 */
export const toTexts = (raw: string, name: string): string[] => splitBubbles(parseReply(raw, knownTags()).text, [name])

async function latestChat(characterId: string): Promise<PromptThread | undefined> {
  if (!isUsable('chat')) return
  return (await loadRepo<{ latestWith(id: string): Promise<PromptThread | undefined> }>('chat')).latestWith(characterId)
}
/** 最近在聊天裡說的，短信才不會像沒聊過一樣。 */
function chatText(chat: PromptThread | undefined, { charName, userName: user }: Pick<ChatLinkContext, 'charName' | 'userName'>): string {
  const lines = (chat?.messages ?? []).filter((m) => m.text).slice(-RECENT)
  if (!lines.length) return ''
  const time = formatDateTime(new Date(lines.at(-1)!.at ?? Date.now()))
  return [wording('sms.ai.chats', { user, time }), ...lines.map((m) => `${m.from === 'me' ? user : charName}：${clip(m.text)}`)].join('\n')
}
const EVENTS: Record<string, string> = { blocked: 'sms.ai.wasBlocked', unblocked: 'sms.ai.wasFreed', shut: 'sms.ai.wasShut', opened: 'sms.ai.wasOpened' }
const asLine = (user: string) => ({ id, from, text, at, did }: SmsMessage): PromptThread['messages'][number] =>
  (from === 'event' ? { id, from: 'me', text: wording(EVENTS[text], { user }), at } : { id, from, text, at, did })

/** act：做他順便寫的事（更新日曆、換城市），回傳做了哪些。短信確定收得到才做。 */
interface Written { texts: string[]; act: () => Promise<string[]> }
export async function write({ thread, messages }: SmsDetail, why: Why, signal: AbortSignal): Promise<Written> {
  if (!aiReady.value) {
    await new Promise((done) => { setTimeout(done, 1200) })
    return { texts: [why === 'shut' ? SAMPLE_SHUT : sampleReply(messages.length)], act: async () => [] }
  }
  const chat = await latestChat(thread.id)
  // 短信本身就是這次的記錄，「近況」裡不用再說一次。
  const personaId = (await chosenMe())?.id ?? chat?.contact.personaId
  const contact = { ...chat?.contact, personaId, id: chat?.contact.id ?? `sms:${thread.id}`, name: thread.name, characterId: thread.id, links: { ...chat?.contact.links, 'sms/recent': false } }
  const user = callMe(await meFor(contact))
  const ctx = await contextFor({ contact, messages: messages.map(asLine(user)) }, true, 'anywhere')
  const { char } = ctx.variables
  ctx.variables.life = [ctx.variables.life, chatText(chat, { charName: char, userName: user })].filter(Boolean).join('\n\n')
  const raw = await askReply(ctx, { signal, also: wording(TASKS[why], { user }) })
  const texts = toTexts(raw, char)
  if (!texts.length) throw new AiError('empty')
  const link = { chatId: contact.id, characterId: thread.id, personaId, charName: char, userName: user }
  return { texts, act: () => runActions(parseReply(raw, knownTags()).found, link, contact.links, 'anywhere') }
}
