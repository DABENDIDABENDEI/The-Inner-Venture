import { describe, expect, it } from 'vitest'
import { matchesBinding, resolveIdentity } from '@/core/identity'
import { coverImage, eligibleEntries, newBook, normalizeDetails } from '../books'
import type { BookDetails, WorldBook } from '../types'

const alice = { id: 'a', name: 'A', seed: 1, avatarId: 'img-a' }
const bob = { id: 'b', name: 'B', seed: 2, avatarId: 'img-b' }
const cards = [alice, bob]
const chat = { id: 'private', name: 'A', characterId: 'a', seed: 0 }
const group = { id: 'group', name: 'A', seed: 1 }
function book(...ids: string[]): BookDetails {
  return { ...newBook(), name: 'Story', binding: { kind: 'characters', ids } }
}

describe('worldbook cover', () => {
  it('keeps a saved design independent of title and resolves only one linked photo', () => {
    const original = book('a')
    expect(normalizeDetails({ ...original, name: 'Renamed' }).design).toBe(original.design)
    expect(coverImage(original, cards)).toBe('img-a')
    expect(coverImage(original, [{ ...alice, avatarId: 'changed' }])).toBe('changed')
    expect(coverImage(original, [{ ...alice, avatarId: undefined }])).toBeUndefined()
    expect(coverImage(original, [])).toBeUndefined()
    expect(coverImage(book('a', 'b'), [alice])).toBeUndefined()
    expect(coverImage(book(), cards)).toBeUndefined()
  })
  it('only follows a selected representative while still linked', () => {
    const both = book('a', 'b')
    both.cover = { kind: 'character', characterId: 'b' }
    expect(coverImage(both, cards)).toBe('img-b')
    expect(coverImage(both, [alice])).toBeUndefined()
    both.binding = { kind: 'characters', ids: ['a'] }
    expect(coverImage(both, cards)).toBeUndefined()
    expect(normalizeDetails(both).cover).toEqual({ kind: 'builtin' })
  })
  it('never overwrites manual choices when a card changes or is unavailable', () => {
    const saved = book('a')
    saved.cover = { kind: 'image', imageId: 'mine' }
    expect(coverImage(saved, cards)).toBe('mine')
    expect(coverImage(saved, [])).toBe('mine')
    saved.cover = { kind: 'builtin' }
    expect(coverImage(saved, cards)).toBeUndefined()
  })
})

describe('scope and identity', () => {
  it('does not expose private entries in groups, after disabling cards, or when removing every selection', () => {
    const scope = book('a').binding
    expect(matchesBinding(scope, chat, cards)).toBe(true)
    expect(matchesBinding(scope, chat, [])).toBe(false)
    expect(matchesBinding(scope, group, cards)).toBe(false)
    expect(matchesBinding(normalizeDetails(book()).binding, chat, cards)).toBe(false)
    expect(matchesBinding({ kind: 'chats', ids: ['group'] }, group, cards)).toBe(true)
    expect(matchesBinding({ kind: 'chats', ids: ['group'] }, chat, cards)).toBe(false)
    expect(matchesBinding({ kind: 'global' }, group, [])).toBe(true)
  })
  it('checks both levels of enabled switches before handing off entries', () => {
    const entry = { id: 'entry', title: '', keys: [], content: 'test', on: true, always: true }
    const first: WorldBook = { ...book('a'), id: '1', on: true, entries: [entry, { ...entry, on: false }] }
    const all = [first, { ...first, id: '2', on: false }]
    expect(eligibleEntries(all, chat, cards)).toEqual([{ ...entry, bookId: first.id, bookName: first.name }])
    expect(eligibleEntries(all, group, cards)).toEqual([])
  })
  it('uses IDs, respects local overrides and never mutates a contact', () => {
    expect(resolveIdentity(group, cards).avatarId).toBeUndefined()
    expect(resolveIdentity(chat, cards)).toMatchObject({ seed: 1, avatarId: 'img-a' })
    expect(resolveIdentity({ ...chat, nickname: 'C', avatarId: 'other' }, cards)).toMatchObject({ name: 'C', avatarId: 'other' })
    expect(chat.seed).toBe(0)
  })
})
