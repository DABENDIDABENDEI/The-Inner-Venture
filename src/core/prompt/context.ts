// 把一段對話需要的資料找齊：角色卡 → 世界書 → 使用者 → 記憶 → 其他 App 的近況 → 聊天記錄。
// 聊天、組裝預覽、空間留言都走這裡，所以看到的和送出的是同一份。
import { isUsable, loadRepo, type ShareCard, type TalkCall, type TalkEvent, type TalkQuote, type TalkSticker, type TalkVoice } from '@/core/feature'
import { callMe, listCharacters, matchesBinding, meFor, type Binding, type ChatSummary } from '@/core/identity'
import type { AgentStep } from '@/core/agent'
import { currentLocale, formatDateTime, i18n } from '@/core/i18n'
import { abilityText, inviteName, lifeText, type Deed, type LinkChoices, type Reach } from '@/core/links'
import { wording } from '@/core/wording'
import { groupContext } from './group'
import { memoryText, type MemoryItem } from './memories'
import { featureSlots, fillNames } from './slots'
import type { EntryRule, HistoryLine, PromptContext, PromptMode, TemplateBlock } from './types'

/** 群裡的一位。nick 是他在這個群的暱稱，muted 是被禁言。 */
export interface GroupMember { id: string; name: string; nick?: string; muted?: boolean }
export interface PromptThread {
  /** 有 members 就是群聊，left 是離開的人（以前說過話）。recall：成員記得自己和你的私聊，沒設過就是記得。 */
  contact: ChatSummary & { presetId?: string; memory?: string; memoryItems?: MemoryItem[]; links?: LinkChoices; members?: GroupMember[]; left?: GroupMember[]; recall?: boolean }
  /** who：群聊裡是哪一位說的。 */
  messages: { id: string; from: 'me' | 'them'; text: string; at?: number; who?: string; event?: TalkEvent; voice?: TalkVoice; call?: TalkCall; quote?: TalkQuote; sticker?: TalkSticker; imageId?: string; share?: Pick<ShareCard, 'text' | 'invite' | 'mark'>; did?: string[]; steps?: AgentStep[] }[]
}
export interface PromptCard {
  id: string; name: string; tagline: string; personality: string; scenario: string
  description?: string; examples?: string; systemPrompt?: string; finalPrompt?: string
}

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`prompt.${key}`, args)

/** 群聊裡看得出是誰的名字：群暱稱優先。 */
export const callMember = (m?: Pick<GroupMember, 'name' | 'nick'>): string => m?.nick?.trim() || m?.name || ''

export async function getCard(id?: string): Promise<PromptCard | undefined> {
  if (!id || !isUsable('character')) return
  return (await loadRepo<{ get(id: string): Promise<PromptCard | undefined> }>('character')).get(id)
}

export async function getEntries(chat: ChatSummary): Promise<EntryRule[]> {
  if (!isUsable('worldbook')) return []
  return (await loadRepo<{ entriesFor(chat: ChatSummary): Promise<EntryRule[]> }>('worldbook')).entriesFor(chat)
}

export interface Preset { name: string; mode?: PromptMode; blocks: TemplateBlock[] }
/** 對話指定的預設組；沒指定就用目前使用中的。提示詞功能關掉時用內建的最小一組。online：只挑線上的，互動那種敘述不適合留言。 */
export async function getPreset(id?: string, online = false): Promise<Preset> {
  const fallback = { name: '', blocks: [{ title: '', role: 'system' as const, on: true, text: t('fallback') }] }
  if (!isUsable('prompts')) return fallback
  type List = { presets: (Preset & { id: string })[]; activeId: string }
  const { presets: all, activeId } = await (await loadRepo<{ list(): Promise<List> }>('prompts')).list()
  const presets = online ? all.filter((p) => p.mode !== 'interact') : all
  return presets.find((p) => p.id === id) ?? presets.find((p) => p.id === activeId) ?? presets[0] ?? fallback
}

/** 有標題的段落，空的不寫。 */
export function sections(rows: [string, string | undefined][]): string {
  return rows.filter(([, text]) => text?.trim()).map(([label, text]) => `${t(`labels.${label}`)}${text!.trim()}`).join('\n')
}

function cardVariables(card: PromptCard | undefined, names: { char: string; user: string }) {
  const fill = (text?: string): string => fillNames(text ?? '', names).trim()
  const examples = fill(card?.examples)
  return {
    char_card: card ? `${wording('prompt.card')}\n` + sections([['name', card.name], ['tagline', fill(card.tagline)], ['description', fill(card.description)], ['personality', fill(card.personality)], ['scenario', fill(card.scenario)]]) : '',
    examples: examples && `${wording('prompt.examples', { char: names.char })}\n${examples}`,
    card_system: fill(card?.systemPrompt),
    card_final: fill(card?.finalPrompt),
  }
}

const LONG = 3 * 3_600_000
/** 現在幾點。隔了很久才又說話時，連上次是什麼時候一起說，他才不會當成剛剛還在聊。 */
export function nowText(messages: PromptThread['messages'], user: string): string {
  const now = new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'full', timeStyle: 'short', hour12: false }).format(new Date())
  const last = messages.filter((m) => m.from === 'them').at(-1)?.at
  const gap = last && Date.now() - last > LONG ? wording('prompt.gap', { user, time: formatDateTime(new Date(last)) }) : ''
  return wording('prompt.now', { now }) + gap
}

/** 事件裡的 me 和角色 id 換成名字。 */
export const eventNames = ({ by, to, text = '' }: TalkEvent, nameOf: (id?: string) => string) =>
  ({ by: nameOf(by), to: (to ?? '').split(',').map((id) => nameOf(id)).filter(Boolean).join('、'), text })
/** 通話記錄寫成：誰打給誰、聊了多久、電話裡說了什麼。 */
function callText({ from, who, call }: PromptThread['messages'][number], nameOf: (id?: string) => string): string {
  if (!call) return ''
  const [me, him] = [nameOf('me'), nameOf(who)]
  // 群通話：to 是接了的那幾位。
  const others = call.who?.filter((id) => id !== who).map(nameOf) ?? [him]
  const to = [...(from === 'me' ? [] : [me]), ...(call.who || from === 'me' ? others : [])].join('、')
  const names = { by: from === 'me' ? me : him, to }
  const lines = (call.lines ?? []).map((l) => `${l.me ? me : nameOf(l.who)}：${l.text}`)
  return [t(`calls.${call.who ? 'group.' : ''}${call.state}`, { ...names, n: Math.max(1, Math.round((call.seconds ?? 0) / 60)) }), ...lines].join('\n')
}
/** 他的語音寫成標記，和他自己要寫的格式一樣，之後才不會寫錯。 */
const wordsOf = ({ from, voice, text }: PromptThread['messages'][number]): string => (!voice ? text : from === 'me' ? t('voice', { text }) : `<voice>${text}</voice>`)
/** 他的邀請也寫成標記；你接受了沒是下一行的事件。你邀他的就寫成一句話。 */
function shareText({ from, share }: PromptThread['messages'][number], nameOf: (id?: string) => string): string {
  if (!share?.invite) return (from === 'them' && share?.mark) || share?.text || ''
  const { key, detail } = share.invite
  return from === 'me' ? t('invited', { user: nameOf('me'), text: share.text }) : `<invite>${[inviteName(key) || share.text, detail].filter(Boolean).join('｜')}</invite>`
}
const QUOTE = 40
/** 他引用的寫成標記，和他自己要寫的格式一樣；你引用的寫成一句話。 */
function quoteText({ from, quote }: PromptThread['messages'][number], nameOf: (id?: string) => string): string {
  if (!quote) return ''
  const text = quote.text.replace(/\s+/g, ' ')
  const short = text.length > QUOTE ? `${text.slice(0, QUOTE)}…` : text
  return from === 'me' ? `${t('quoted', { name: nameOf(quote.who), text: short })}\n` : `<quote>${short}</quote>`
}
/** 有名稱的表情包只說是哪一張，不附圖；他的寫成標記，和他自己要寫的格式一樣。 */
function pictureText({ from, sticker, imageId }: PromptThread['messages'][number]): string {
  if (sticker) return from === 'me' ? t('sticker', { name: sticker.name || '?' }) : `<sticker>${sticker.name}</sticker>`
  return imageId ? t('image') : ''
}
/** 分享卡、圖片、語音、通話和拍一拍也要讓他看得懂。nameOf：me 或角色 id 換成名字。 */
export function historyLine(m: PromptThread['messages'][number], nameOf: (id?: string) => string = () => ''): HistoryLine {
  const event = m.event && t(`events.${m.event.kind}`, eventNames(m.event, nameOf))
  const parts = [event, shareText(m, nameOf), pictureText(m), callText(m, nameOf), wordsOf(m)]
  return { id: m.id, role: m.from === 'me' || m.call ? 'user' : 'assistant', content: quoteText(m, nameOf) + parts.filter(Boolean).join('\n'), ...(m.imageId && !m.sticker?.name ? { imageId: m.imageId } : {}) }
}

/** 他最近幾次順手做的事，讓他記得做過。 */
const RECENT_DEEDS = 6
/** Agent 模式改過的東西，寫法和 did 一樣。只是查看的不算。 */
const madeBy = (steps: AgentStep[] = []): string[] => steps.filter((s) => s.write && s.state === 'done' && s.brief).map((s) => `${s.label}：${s.brief}`)
export const deeds = (messages: PromptThread['messages']): Deed[] => messages.map((m) => ({ at: m.at, did: [...m.did ?? [], ...madeBy(m.steps)] }))
  .filter((m) => m.did.length).slice(-RECENT_DEEDS).map(({ at, did }) => ({ time: at ? formatDateTime(new Date(at)) : '', did }))

export async function contextFor(thread: PromptThread, online = false, reach: Reach = 'all'): Promise<PromptContext> {
  if (thread.contact.members) return groupContext(thread, reach)
  const { contact, messages } = thread
  const [card, me, entries, preset] = await Promise.all([getCard(contact.characterId), meFor(contact), getEntries(contact), getPreset(contact.presetId, online)])
  // 暱稱是你給他的備註，他的本名仍以角色卡為準。
  const names = { char: card?.name ?? contact.name, user: callMe(me) }
  const link = { chatId: contact.id, characterId: card && contact.characterId, personaId: me?.id, charName: names.char, userName: names.user }
  const [life, own, abilities] = await Promise.all([lifeText(link, contact.links), featureSlots(link), abilityText(link, contact.links, reach, deeds(messages))])
  const memory = memoryText(contact, messages)
  return {
    chatId: contact.id, blocks: preset.blocks, preset: preset.name, mode: preset.mode, entries,
    history: messages.map((m) => historyLine(m, (id) => (id === 'me' ? names.user : names.char))).filter((h) => h.content),
    variables: {
      ...own, ...names, ...cardVariables(card, names),
      persona: me ? `${wording('prompt.persona', { user: names.user })}\n` + sections([['name', me.name], ['bio', me.bio]]) : '',
      memory: memory ? `${wording('prompt.memory')}\n${memory}` : '',
      life: life && `${wording('prompt.life', { user: names.user })}\n${life}`,
      time: nowText(messages, names.user), abilities,
    },
  }
}

/** 從實際對話讀取，不標記已讀、不寫入試算內容。 */
export async function loadPromptContext(chatId: string): Promise<PromptContext> {
  if (!isUsable('chat')) throw new Error('Chat unavailable')
  const thread = await (await loadRepo<{ getThread(id: string): Promise<PromptThread | undefined> }>('chat')).getThread(chatId)
  if (!thread) throw new Error('Unknown conversation')
  return contextFor(thread)
}

export async function previewTarget(bookId: string, chats: ChatSummary[]) {
  if (!bookId || !isUsable('worldbook')) return
  type Target = { binding: Binding; name: string }
  const book = await (await loadRepo<{ get(id: string): Promise<Target | undefined> }>('worldbook')).get(bookId)
  if (!book) return
  const cards = await listCharacters()
  return { name: book.name, chatId: chats.find((c) => matchesBinding(book.binding, c, cards))?.id }
}
