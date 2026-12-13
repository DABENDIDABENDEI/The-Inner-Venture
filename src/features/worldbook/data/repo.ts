import type { WorldBook, WorldEntry } from '../types'

export interface WorldbookRepo {
  list(): Promise<WorldBook[]>
  get(id: string): Promise<WorldBook | undefined>
  setBookOn(id: string, on: boolean): Promise<void>
  saveEntry(bookId: string, e: Omit<WorldEntry, 'id'> & { id?: string }): Promise<WorldEntry>
  removeEntry(bookId: string, entryId: string): Promise<void>
}
