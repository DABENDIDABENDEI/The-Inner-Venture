import type { EntryRule } from '@/core/prompt'
import type { ChatSummary } from '@/core/identity'
import type { BookLink } from '../books'
import type { StBook } from '../logic/cardBook'
import type { BookDetails, WorldBook, WorldEntry } from '../types'

export interface WorldbookRepo {
  list(): Promise<WorldBook[]>
  get(id: string): Promise<WorldBook | undefined>
  saveBook(input: BookDetails, id?: string): Promise<WorldBook>
  removeBook(id: string): Promise<void>
  /** 按範圍和開關篩選，關鍵字匹配留給提示詞組裝層。 */
  entriesForChat(chatId: string): Promise<EntryRule[]>
  /** 同上，直接給對話資料（還沒有對話、只有角色時也能用）。 */
  entriesFor(chat: ChatSummary): Promise<EntryRule[]>
  /** 角色卡頁用：每本書和這位角色的關係。綁定只記在書上，角色卡不另外存。 */
  linksOf(characterId: string): Promise<BookLink[]>
  setLinked(bookId: string, characterId: string, on: boolean): Promise<void>
  /** 為角色新建一本只給他用的書，可以帶入角色卡內嵌的世界書。 */
  createFor(characterId: string, name: string, book?: StBook): Promise<string>
  /** 只屬於角色的書合成一本，放進匯出的角色卡。 */
  exportFor(characterId: string): Promise<StBook | undefined>
  setBookOn(id: string, on: boolean): Promise<void>
  saveEntry(bookId: string, e: Omit<WorldEntry, 'id'> & { id?: string }): Promise<WorldEntry>
  removeEntry(bookId: string, entryId: string): Promise<void>
}
