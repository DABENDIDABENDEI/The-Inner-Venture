import type { Sheet, SideNote, Sticker } from '@/core/paper'

export const COVERS = ['navy', 'wine', 'forest', 'camel', 'rose', 'slate'] as const
export type Cover = (typeof COVERS)[number]
/** 他多久寫好：馬上、過一陣子（幾十分鐘內）、隔天。 */
export const PACES = ['now', 'soon', 'late'] as const
export type Pace = (typeof PACES)[number]
export type Who = 'me' | 'him'

/** 和一位角色的一本日記，id 就是角色 id。holder：日記本現在在誰那裡；since：什麼時候開始。dueAt：他預計寫好的時間。adorned：封面和內頁他布置過了。 */
export interface DiaryBook {
  id: string
  title: string
  cover: Cover
  sticker?: Sticker
  sheet: Sheet
  holder: Who
  since: number
  pace: Pace
  dueAt?: number
  adorned?: boolean
  sample?: boolean
}
/** tucked：夾在這頁的小紙條，found 是對方打開過了。given：交給對方以後他才看得到。read：對方看過了。 */
export interface DiaryPage {
  id: string
  characterId: string
  by: Who
  at: number
  text: string
  weather?: string
  mood?: string
  stickers: Sticker[]
  notes: SideNote[]
  tucked?: string
  found?: boolean
  given?: boolean
  read?: boolean
  sample?: boolean
}
export type PageDraft = Pick<DiaryPage, 'characterId' | 'text' | 'weather' | 'mood' | 'stickers' | 'tucked'> & { id?: string }

/** 他寫好的一頁。notes 是寫在你的日記旁邊的。say：還給你時在聊天裡說的話。 */
export interface HisPage {
  text: string
  weather?: string
  mood?: string
  stickers: Sticker[]
  tucked?: string
  notes: { quote: string; text: string }[]
  say: string
  book?: Partial<Pick<DiaryBook, 'title' | 'cover' | 'sticker' | 'sheet'>>
}
export interface BookInfo { book: DiaryBook; count: number; last?: DiaryPage; unread: number }
