export const HIS_APPS = ['memo', 'album', 'chats', 'browser'] as const
export type HisAppId = (typeof HIS_APPS)[number]

/** 鎖屏密碼和鎖屏上的提示。沒有就是沒設密碼。 */
export interface Lock { code: string; hint: string }
/** notice：你最近傳給他的那句。 */
export interface LockInfo { lock?: Lock; notice?: { from: string; seed: number; avatarId?: string; text: string; time: string } }
/** at 是寫下的時間；很早以前存的只有 date 那幾個字。 */
export interface Memo { id: string; title: string; body: string; at?: number; date?: string; pinned?: boolean }
/** what：畫面裡有什麼。assetId：你在聊天裡傳給他的真的照片。 */
export interface AlbumShot { id: string; what: string; note?: string; at: number; assetId?: string }
export interface ChatLine { from: 'him' | 'them'; text: string }
export interface ChatLog { id: string; name: string; seed: number; avatarId?: string; at: number; lines: ChatLine[] }
export interface Visit { id: string; kind: 'search' | 'page'; text: string; at: number }

export interface HisAppData {
  memo: Memo[]
  album: AlbumShot[]
  chats: ChatLog[]
  browser: Visit[]
}

/** 一次多出來的內容。沒有 id，放進去時才給。 */
export interface PhoneNews {
  lock?: Lock
  memos: Omit<Memo, 'id'>[]
  shots: Omit<AlbumShot, 'id'>[]
  visits: Omit<Visit, 'id'>[]
  chats: { name: string; at: number; lines: ChatLine[] }[]
}

/** 你上次拿起這支手機的時間，和打開過的 App。 */
export interface Peek { at: number; apps: HisAppId[] }
/** 每位角色一筆。madeAt：上次更新內容的時間。every：打開時隔幾小時就更新，0 是關閉。fresh：有新內容、你還沒打開看的。 */
export interface PhoneRow {
  id: string
  lock?: Lock
  shots: AlbumShot[]
  visits: Visit[]
  chats: ChatLog[]
  madeAt?: number
  every?: number
  fresh?: HisAppId[]
  peek?: Peek
}
/** 他手機裡有的東西，不含和你的聊天。 */
export interface PhoneContents extends PhoneRow { memos: Memo[] }
