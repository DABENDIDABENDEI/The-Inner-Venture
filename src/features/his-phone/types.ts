export type HisAppId = 'memo' | 'album' | 'chats' | 'browser'

/** locked：有沒有設密碼。notice：你最近傳給他的那句。 */
export interface LockInfo { locked: boolean; hint: string; notice?: { from: string; seed: number; avatarId?: string; text: string; time: string } }
export interface Memo { id: string; title: string; body: string; date: string; pinned?: boolean }
export interface AlbumShot { id: string; tone: number; caption: string; date: string }
export interface ChatLine { from: 'him' | 'them'; text: string }
export interface ChatLog { id: string; name: string; seed: number; avatarId?: string; time: string; lines: ChatLine[] }
export interface Visit { id: string; kind: 'search' | 'page'; text: string; time: string }

export interface HisAppData {
  memo: Memo[]
  album: AlbumShot[]
  chats: ChatLog[]
  browser: Visit[]
}
