import { matchesBinding, type CharacterSummary, type ChatSummary } from '@/core/identity'
import { designs, type BookDetails, type WorldBook } from './types'

export function newBook(): BookDetails {
  return {
    name: '', note: '', binding: { kind: 'global' }, cover: { kind: 'auto' },
    design: designs[Math.floor(Math.random() * designs.length)],
  }
}

export function coverImage({ binding, cover }: Pick<BookDetails, 'binding' | 'cover'>, cards: CharacterSummary[]) {
  if (cover.kind === 'image') return cover.imageId
  if (cover.kind === 'builtin' || binding.kind !== 'characters') return
  const id = cover.kind === 'character' ? cover.characterId : binding.ids.length === 1 ? binding.ids[0] : undefined
  if (id && binding.ids.includes(id)) return cards.find((c) => c.id === id)?.avatarId
}

export function normalizeDetails(input: BookDetails): BookDetails {
  const { binding, cover, design } = input
  const name = input.name.trim()
  if (!name || (cover.kind === 'image' && !cover.imageId)) throw new Error('Invalid book')
  const detached = cover.kind === 'character' && (binding.kind !== 'characters' || !binding.ids.includes(cover.characterId))
  return {
    name, note: input.note.trim(), design,
    binding: binding.kind === 'global' ? { kind: 'global' } : { kind: binding.kind, ids: [...new Set(binding.ids)] },
    cover: detached ? { kind: 'builtin' } : { ...cover },
  }
}

export function eligibleEntries(books: WorldBook[], chat: ChatSummary, cards: CharacterSummary[]) {
  return books.filter((book) => book.on && matchesBinding(book.binding, chat, cards))
    .flatMap((book) => book.entries.filter((entry) => entry.on).map((entry) => ({
      ...entry, bookId: book.id, bookName: book.name,
    })))
}

export type BookLink = { id: string; name: string; on: boolean; count: number; state: 'linked' | 'global' | 'chats' | 'free' }

/** 從角色卡看過去，每本書和這位角色的關係。 */
export function linkOf(book: WorldBook, characterId: string): BookLink {
  const { binding } = book
  const state = binding.kind === 'characters' ? (binding.ids.includes(characterId) ? 'linked' : 'free') : binding.kind
  return { id: book.id, name: book.name, on: book.on, count: book.entries.length, state }
}

/** 綁定或解除。只動「指定角色」的書；全部對話和指定對話的範圍不能從角色卡改。 */
export function setLinked(book: WorldBook, characterId: string, on: boolean): void {
  if (book.binding.kind !== 'characters') throw new Error('Not a character book')
  const ids = book.binding.ids.filter((id) => id !== characterId)
  Object.assign(book, normalizeDetails({ ...book, binding: { kind: 'characters', ids: on ? [...ids, characterId] : ids } }))
}
