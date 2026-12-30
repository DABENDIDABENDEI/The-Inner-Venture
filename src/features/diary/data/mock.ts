import { emit } from '@/core/events'
import { listCharacters } from '@/core/identity'
import { sheetFor } from '@/core/paper'
import { hashOf } from '@/core/scenes'
import { collection, newId } from '@/core/storage'
import { COVERS, type DiaryBook, type DiaryPage } from '../types'
import type { DiaryRepo } from './repo'
import { sampleBooks, samplePages } from './samples'

const books = collection<DiaryBook>('diary_books', sampleBooks(), () => undefined)
const pages = collection<DiaryPage>('diary_pages', samplePages(), () => undefined)

async function editBook(id: string, change: (row: DiaryBook) => void): Promise<void> {
  await books.update((rows) => { const row = rows.find((b) => b.id === id); if (row) change(row) })
  emit('diary:changed', undefined)
}
async function editPage(id: string, change: (row: DiaryPage) => void): Promise<void> {
  await pages.update((rows) => { const row = rows.find((p) => p.id === id); if (row) change(row) })
  emit('diary:changed', undefined)
}
const pagesOf = async (id: string): Promise<DiaryPage[]> => (await pages.list()).filter((p) => p.characterId === id).sort((a, b) => a.at - b.at)
const drop = <T extends { id: string }>(rows: T[], gone: (row: T) => boolean): void => { for (const row of rows.filter(gone)) rows.splice(rows.indexOf(row), 1) }

const repo: DiaryRepo = {
  async books() {
    const [list, all, cards] = await Promise.all([books.list(), pages.list(), listCharacters()])
    return list.filter((b) => cards.some((c) => c.id === b.id)).sort((a, b) => b.since - a.since).map((book) => {
      const mine = all.filter((p) => p.characterId === book.id).sort((a, b) => a.at - b.at)
      return { book, count: mine.length, last: mine.at(-1), unread: mine.filter((p) => p.by === 'him' && !p.read).length }
    })
  },
  book: async (id) => (await books.list()).find((b) => b.id === id),
  pages: pagesOf,
  page: async (id) => (await pages.list()).find((p) => p.id === id),
  async start(id) {
    const found = await repo.book(id)
    if (found) return found
    const book: DiaryBook = { id, title: '', cover: COVERS[hashOf(id) % COVERS.length], sheet: sheetFor(id), holder: 'me', since: Date.now(), pace: 'soon' }
    await books.update((rows) => { if (!rows.some((b) => b.id === id)) rows.push(book) })
    emit('diary:changed', undefined)
    return book
  },
  update: (id, patch) => editBook(id, (row) => { Object.assign(row, patch) }),
  async save({ id, ...draft }) {
    const at = Date.now()
    const key = await pages.update((rows) => {
      const old = rows.find((p) => p.id === id && !p.given)
      if (old) return Object.assign(old, draft).id
      const row: DiaryPage = { ...draft, id: newId(), by: 'me', at, notes: [] }
      rows.push(row)
      return row.id
    })
    emit('diary:changed', undefined)
    return key
  },
  async removePage(id) {
    await pages.update((rows) => drop(rows, (p) => p.id === id))
    emit('diary:changed', undefined)
  },
  addNote: (pageId, note) => editPage(pageId, (row) => { row.notes.push({ ...note, id: newId() }) }),
  removeNote: (pageId, noteId) => editPage(pageId, (row) => { row.notes = row.notes.filter((n) => n.id !== noteId) }),
  async seen(id, tucked) {
    const row = await repo.page(id)
    if (row && (!row.read || (tucked && !row.found))) await editPage(id, (p) => { p.read = true; if (tucked) p.found = true })
  },
  async hand(id, dueAt) {
    await pages.update((rows) => { for (const p of rows) if (p.characterId === id && p.by === 'me') p.given = true })
    await editBook(id, (row) => { Object.assign(row, { holder: 'him', since: Date.now(), dueAt }) })
  },
  async giveBack(id, { notes, book, text, weather, mood, stickers, tucked }) {
    const ok = await books.update((rows) => {
      const row = rows.find((b) => b.id === id)
      if (row?.holder !== 'him') return false
      Object.assign(row, { holder: 'me', since: Date.now(), dueAt: undefined, ...(book ? { ...book, adorned: true } : {}) })
      return true
    })
    if (!ok) return
    const page: DiaryPage = { id: newId(), characterId: id, by: 'him', at: Date.now(), text, weather, mood, stickers, tucked, notes: [], given: true }
    await pages.update((rows) => {
      const yours = rows.filter((p) => p.characterId === id && p.by === 'me' && p.given).sort((a, b) => a.at - b.at).reverse()
      for (const p of yours) p.read = p.found = true
      // 找得到原文的那一頁才寫上去；找不到就寫在你最近那頁的下面。
      for (const n of notes) (yours.find((p) => p.text.includes(n.quote)) ?? yours[0])?.notes.push({ id: newId(), ...n, by: id })
      rows.push(page)
    })
    emit('diary:changed', undefined)
    return page
  },
  async remove(id) {
    await books.update((rows) => drop(rows, (b) => b.id === id))
    await pages.update((rows) => drop(rows, (p) => p.characterId === id))
    emit('diary:changed', undefined)
  },
}
export default repo
