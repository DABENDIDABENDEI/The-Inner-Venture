import type { SideNote } from '@/core/paper'
import type { BookInfo, DiaryBook, DiaryPage, HisPage, PageDraft } from '../types'

/** 只管資料。他什麼時候寫、寫什麼在 logic/。寫入後都會發 diary:changed。 */
export interface DiaryRepo {
  /** 每一本，最近換手的在前。角色卡已經刪掉的不算。 */
  books(): Promise<BookInfo[]>
  book(characterId: string): Promise<DiaryBook | undefined>
  /** 舊的在前。 */
  pages(characterId: string): Promise<DiaryPage[]>
  page(id: string): Promise<DiaryPage | undefined>
  /** 開一本新的；已經有了就回傳原本那本。 */
  start(characterId: string): Promise<DiaryBook>
  update(characterId: string, patch: Partial<DiaryBook>): Promise<void>
  /** 我寫的一頁，回傳 id。還沒交出去的可以改。 */
  save(draft: PageDraft): Promise<string>
  removePage(id: string): Promise<void>
  addNote(pageId: string, note: Omit<SideNote, 'id'>): Promise<void>
  removeNote(pageId: string, noteId: string): Promise<void>
  /** 我打開看過了；tucked 是連夾著的紙條也打開了。 */
  seen(pageId: string, tucked?: boolean): Promise<void>
  /** 交給他。dueAt：他預計寫好的時間。 */
  hand(characterId: string, dueAt: number): Promise<void>
  /** 他寫好了，還給我。日記本不在他那裡就不寫，回傳 undefined。 */
  giveBack(characterId: string, page: HisPage): Promise<DiaryPage | undefined>
  remove(characterId: string): Promise<void>
}
