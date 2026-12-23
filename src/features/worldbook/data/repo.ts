import type { EntryRule } from '@/core/prompt'
import type { BookDetails, WorldBook, WorldEntry } from '../types'

export interface WorldbookRepo {
  list(): Promise<WorldBook[]>
  get(id: string): Promise<WorldBook | undefined>
  saveBook(input: BookDetails, id?: string): Promise<WorldBook>
  removeBook(id: string): Promise<void>
  /** 按範圍和開關篩選，關鍵字匹配留給提示詞組裝層。 */
  entriesForChat(chatId: string): Promise<EntryRule[]>
  setBookOn(id: string, on: boolean): Promise<void>
  saveEntry(bookId: string, e: Omit<WorldEntry, 'id'> & { id?: string }): Promise<WorldEntry>
  removeEntry(bookId: string, entryId: string): Promise<void>
}
