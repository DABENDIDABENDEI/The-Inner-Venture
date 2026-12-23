import { isUsable, loadRepo } from '@/core/feature'
import { listCharacters, matchesBinding, type ChatSummary, type Binding } from '@/core/identity'
import type { EntryRule, PromptContext, TemplateBlock } from './types'

interface Thread {
  contact: ChatSummary
  messages: { id: string; from: 'me' | 'them'; text: string }[]
}
interface Card { name: string; tagline: string; personality: string; scenario: string }
interface Persona { id: string; name: string; nickname: string; bio: string }
interface PersonaList { items: Persona[]; activeId: string }

async function getPersona() {
  if (!isUsable('persona')) return
  const repo = await loadRepo<{ list(): Promise<PersonaList> }>('persona')
  const { items, activeId } = await repo.list()
  return items.find((p) => p.id === activeId)
}

async function getCard(id?: string) {
  if (!id || !isUsable('character')) return
  return (await loadRepo<{ get(id: string): Promise<Card | undefined> }>('character')).get(id)
}

async function getEntries(chatId: string): Promise<EntryRule[]> {
  if (!isUsable('worldbook')) return []
  return (await loadRepo<{ entriesForChat(id: string): Promise<EntryRule[]> }>('worldbook')).entriesForChat(chatId)
}

/** 從實際對話讀取，不標記已讀、不寫入試算內容。 */
export async function loadPromptContext(chatId: string, blocks: TemplateBlock[]): Promise<PromptContext> {
  if (!isUsable('chat')) throw new Error('Chat unavailable')
  const repo = await loadRepo<{ getThread(id: string): Promise<Thread | undefined> }>('chat')
  const thread = await repo.getThread(chatId)
  if (!thread) throw new Error('Unknown conversation')
  const [card, persona, entries] = await Promise.all([getCard(thread.contact.characterId), getPersona(), getEntries(chatId)])
  return {
    chatId, blocks, entries,
    history: thread.messages.map((m) => ({ id: m.id, role: m.from === 'me' ? 'user' : 'assistant', content: m.text })),
    variables: {
      char: thread.contact.name,
      user: persona?.nickname || persona?.name || 'User',
      char_card: card ? [card.name, card.tagline, card.personality, card.scenario].filter(Boolean).join('\n') : '',
      persona: persona ? [persona.name, persona.bio].filter(Boolean).join('\n') : '',
    },
  }
}

export async function previewTarget(bookId: string, chats: ChatSummary[]) {
  if (!bookId || !isUsable('worldbook')) return
  type Target = { binding: Binding; name: string }
  const book = await (await loadRepo<{ get(id: string): Promise<Target | undefined> }>('worldbook')).get(bookId)
  if (!book) return
  const cards = await listCharacters()
  return { name: book.name, chatId: chats.find((c) => matchesBinding(book.binding, c, cards))?.id }
}
