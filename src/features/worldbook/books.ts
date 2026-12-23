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
