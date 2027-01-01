import { entrySettings } from '@/core/prompt'
import { collection, newId } from '@/core/storage'
import { isUsable } from '@/core/feature'
import { listCharacters, listChats } from '@/core/identity'
import { eligibleEntries, linkOf, newBook, normalizeDetails, setLinked } from '../books'
import { fromCardBook, toCardBook } from '../logic/cardBook'
import type { WorldbookRepo } from './repo'
import type { WorldBook, WorldEntry } from '../types'

const e = (id: string, title: string, keys: string[], content: string, always = false): WorldEntry => ({ id, title, keys, content, on: true, always })
const books: WorldBook[] = [
  {
    id: 'b1', design: 'rain', binding: { kind: 'global' }, cover: { kind: 'auto' }, name: '下雨的城市', note: '你们住的地方', on: true, entries: [
      e('e1', '城市', ['城市', '这里'], '一座一年有两百天在下雨的海边城市。路灯是蓝色的，晚上很安静。', true),
      e('e2', '水族馆', ['水族馆', '水母'], '城市东边的老水族馆，最里面有一整面墙的水母。他们第一次约会在这里。'),
      e('e3', '蓝色的伞', ['伞', '下雨'], '他送你的蓝色长柄伞，伞柄上刻着一条小鱼。'),
    ],
  },
  {
    id: 'b2', design: 'story', binding: { kind: 'global' }, cover: { kind: 'auto' }, name: '读书会', note: '每周三晚上', on: true, entries: [
      e('e4', '成员', ['读书会', '小林'], '小林、阿青、和你。小林负责找书，也负责迟到。'),
    ],
  },
  { id: 'b3', design: 'moon', binding: { kind: 'global' }, cover: { kind: 'auto' }, name: '猫咪设定', note: '暹罗的小习惯', on: false, entries: [e('e5', '暹罗', ['暹罗', '猫'], '只在下午三点晒太阳，讨厌吹风机。')] },
]

const db = collection('worldbooks', books, (b) => b.cover.kind === 'image' ? b.cover.imageId : undefined)
function find(rows: WorldBook[], id: string): WorldBook {
  const book = rows.find((b) => b.id === id)
  if (!book) throw new Error('Missing book')
  return book
}

const repo: WorldbookRepo = {
  list: db.list,
  async get(id) {
    return (await db.list()).find((b) => b.id === id)
  },
  saveBook(input, id) {
    const details = normalizeDetails(input)
    return db.update((rows) => {
      if (id) return Object.assign(find(rows, id), details)
      const book = { ...details, id: newId(), on: true, entries: [] }
      rows.unshift(book)
      return book
    })
  },
  removeBook(id) {
    return db.update((rows) => {
      const i = rows.findIndex((b) => b.id === id)
      if (i >= 0) rows.splice(i, 1)
    })
  },
  async entriesForChat(chatId) {
    if (!isUsable('worldbook')) return []
    const chat = (await listChats()).find((c) => c.id === chatId)
    if (!chat) return []
    return repo.entriesFor(chat)
  },
  async entriesFor(chat) {
    return eligibleEntries(await db.list(), chat, await listCharacters())
  },
  async linksOf(characterId) {
    return (await db.list()).map((b) => linkOf(b, characterId))
  },
  setLinked(bookId, characterId, on) {
    return db.update((rows) => setLinked(find(rows, bookId), characterId, on))
  },
  createFor(characterId, name, book) {
    const details = normalizeDetails({ ...newBook(), name: book?.name || name, note: String(book?.description ?? ''), binding: { kind: 'characters', ids: [characterId] } })
    const entries = book ? fromCardBook(book).map((e) => ({ ...e, id: newId() })) : []
    return db.update((rows) => {
      const id = newId()
      rows.unshift({ ...details, id, on: true, entries })
      return id
    })
  },
  async exportFor(characterId) {
    return toCardBook((await db.list()).filter((b) => b.binding.kind === 'characters' && b.binding.ids.includes(characterId)))
  },
  setBookOn(id, on) {
    return db.update((rows) => { find(rows, id).on = on })
  },
  saveEntry(bookId, input) {
    const entry = { ...input, ...entrySettings(input), keys: [...input.keys], id: input.id || newId() }
    return db.update((rows) => {
      const { entries } = find(rows, bookId)
      if (input.id) {
        const i = entries.findIndex((e) => e.id === input.id)
        if (i < 0) throw new Error('Missing entry')
        entries[i] = entry
      } else entries.push(entry)
      return entry
    })
  },
  removeEntry(bookId, entryId) {
    return db.update((rows) => {
      const book = find(rows, bookId)
      book.entries = book.entries.filter((e) => e.id !== entryId)
    })
  },
}

export default repo
