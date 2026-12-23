// 把一段對話需要的資料找齊：角色卡 → 世界書 → 使用者 → 記憶 → 其他 App 的近況 → 聊天記錄。
// 聊天、組裝預覽、空間留言都走這裡，所以看到的和送出的是同一份。
import { isUsable, loadRepo } from '@/core/feature'
import { callMe, getMe, listCharacters, matchesBinding, type Binding, type ChatSummary } from '@/core/identity'
import { currentLocale, i18n } from '@/core/i18n'
import { abilityText, lifeText, type LinkChoices } from '@/core/links'
import { fillNames } from './slots'
import type { EntryRule, HistoryLine, PromptContext, TemplateBlock } from './types'

export interface PromptThread {
  contact: ChatSummary & { personaId?: string; presetId?: string; memory?: string; links?: LinkChoices }
  messages: { id: string; from: 'me' | 'them'; text: string; imageId?: string; share?: { text: string } }[]
}
export interface PromptCard {
  id: string; name: string; tagline: string; personality: string; scenario: string
  description?: string; examples?: string; systemPrompt?: string; finalPrompt?: string
}

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`prompt.${key}`, args)

export async function getCard(id?: string): Promise<PromptCard | undefined> {
  if (!id || !isUsable('character')) return
  return (await loadRepo<{ get(id: string): Promise<PromptCard | undefined> }>('character')).get(id)
}

async function getEntries(chat: ChatSummary): Promise<EntryRule[]> {
  if (!isUsable('worldbook')) return []
  return (await loadRepo<{ entriesFor(chat: ChatSummary): Promise<EntryRule[]> }>('worldbook')).entriesFor(chat)
}

/** 對話指定的預設組；沒指定就用目前使用中的。提示詞功能關掉時用內建的最小一組。 */
async function getPreset(id?: string): Promise<{ name: string; blocks: TemplateBlock[] }> {
  const fallback = { name: '', blocks: [{ title: '', role: 'system' as const, on: true, text: t('fallback') }] }
  if (!isUsable('prompts')) return fallback
  type List = { presets: { id: string; name: string; blocks: TemplateBlock[] }[]; activeId: string }
  const { presets, activeId } = await (await loadRepo<{ list(): Promise<List> }>('prompts')).list()
  return presets.find((p) => p.id === id) ?? presets.find((p) => p.id === activeId) ?? presets[0] ?? fallback
}

/** 有標題的段落，空的不寫。 */
function sections(rows: [string, string | undefined][]): string {
  return rows.filter(([, text]) => text?.trim()).map(([label, text]) => `${t(`labels.${label}`)}${text!.trim()}`).join('\n')
}

function cardVariables(card: PromptCard | undefined, names: { char: string; user: string }) {
  const fill = (text?: string): string => fillNames(text ?? '', names).trim()
  const examples = fill(card?.examples)
  return {
    char_card: card ? sections([['name', card.name], ['tagline', fill(card.tagline)], ['description', fill(card.description)], ['personality', fill(card.personality)], ['scenario', fill(card.scenario)]]) : '',
    examples: examples && `${t('examples', names)}\n${examples}`,
    card_system: fill(card?.systemPrompt),
    card_final: fill(card?.finalPrompt),
  }
}

function nowText(): string {
  const now = new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'full', timeStyle: 'short', hour12: false }).format(new Date())
  return t('now', { now })
}

/** 分享卡和圖片也要讓他看得懂。 */
export function historyLine(m: PromptThread['messages'][number]): HistoryLine {
  const parts = [m.share?.text, m.imageId ? t('image') : '', m.text]
  return { id: m.id, role: m.from === 'me' ? 'user' : 'assistant', content: parts.filter(Boolean).join('\n'), ...(m.imageId ? { imageId: m.imageId } : {}) }
}

export async function contextFor({ contact, messages }: PromptThread): Promise<PromptContext> {
  const [card, me, entries, preset] = await Promise.all([getCard(contact.characterId), getMe(contact.personaId), getEntries(contact), getPreset(contact.presetId)])
  // 暱稱是你給他的備註，他的本名仍以角色卡為準。
  const names = { char: card?.name ?? contact.name, user: callMe(me) }
  const link = { chatId: contact.id, characterId: card && contact.characterId, charName: names.char }
  const life = await lifeText(link, contact.links)
  const memory = contact.memory?.trim()
  return {
    chatId: contact.id, blocks: preset.blocks, preset: preset.name, entries,
    history: messages.map(historyLine).filter((h) => h.content),
    variables: {
      ...names, ...cardVariables(card, names),
      persona: me ? sections([['name', me.name], ['bio', me.bio]]) : '',
      memory: memory ? `${t('memory')}\n${memory}` : '',
      life: life && `${t('life', names)}\n${life}`,
      time: nowText(),
      abilities: abilityText(link, contact.links),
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
