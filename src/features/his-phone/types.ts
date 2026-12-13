export type HisAppId = 'memo' | 'album' | 'chats' | 'browser'

export interface LockInfo { hint: string; notice: { from: string; text: string; time: string } }
export interface Memo { id: string; title: string; body: string; date: string; pinned?: boolean }
export interface AlbumShot { id: string; tone: number; caption: string; date: string }
export interface ChatLine { from: 'him' | 'them'; text: string }
export interface ChatLog { id: string; name: string; seed: number; time: string; lines: ChatLine[] }
export interface Visit { id: string; kind: 'search' | 'page'; text: string; time: string }

export interface HisAppData {
  memo: Memo[]
  album: AlbumShot[]
  chats: ChatLog[]
  browser: Visit[]
}
