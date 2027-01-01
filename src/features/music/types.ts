import type { CharacterSummary, Me } from '@/core/identity'

// 音樂功能的資料形狀。cover 是封面漸層的編號（見 logic/covers.ts），pic 是真的封面網址。
/** 編號開頭說明是哪裡來的：`n:` 網易雲的歌、`f:` 自己加的檔案（後面是檔案存在哪裡）。 */
export interface Track {
  id: string
  title: string
  artist: string
  album?: string
  /** 秒；還不知道時是 0，播放時補上。 */
  duration: number
  cover: number
  pic?: string
  /** 檔案裡自帶的歌詞。 */
  lyric?: string
}
export type HeardTrack = Track & { at: number }

/** faved：收藏的歌；files：自己加的檔案；mine：自己建的收藏夾；netease：從網易雲來的，內容跟著那邊更新。 */
export type ListKind = 'faved' | 'files' | 'mine' | 'netease'
/** 網易雲歌單和帳號的關係；imported 是貼連結加進來的。 */
export type ListRole = 'liked' | 'created' | 'followed' | 'imported'
export interface TrackList {
  id: string
  kind: ListKind
  name: string
  count: number
  cover: number
  pic?: string
  /** 網易雲的編號，見 logic/links.ts。 */
  ref?: string
  role?: ListRole
  /** 建立這個歌單的人。 */
  owner?: string
  createdAt?: number
  /** 上次從網易雲讀到歌曲的時間；0 是還沒讀過。 */
  syncedAt?: number
}
export interface OpenList { list: TrackList; tracks: Track[]; saved: boolean }

export type SearchCat = 'all' | 'songs' | 'playlists' | 'albums' | 'artists' | 'together'
export interface SearchResult {
  tracks: Track[]
  playlists: TrackList[]
  albums: TrackList[]
  artists: TrackList[]
  together: Track[]
}
export type LibTab = 'favs' | 'playlists' | 'recent'

/** sub 是翻譯。 */
export interface LyricLine { at: number; text: string; sub?: string }
export type PlayMode = 'list' | 'one' | 'shuffle'
export interface Queue {
  tracks: Track[]
  index: number
  mode: PlayMode
  /** 從哪個列表開始播的。 */
  from?: { id: string; name: string }
}

export interface MusicProfile { name: string; pic?: string; avatarId?: string; seed: number; favCount: number; togetherMinutes: number }
export interface Together { partner?: CharacterSummary; me?: Me; minutes: number }
export interface TogetherRecord { id: string; seconds: number; tracks: Track[] }

/** 音質。伺服器和公開音源各有自己的寫法，見 data/sources。 */
export type Quality = 'standard' | 'high' | 'lossless'
export interface MusicSettings { source: 'public' | 'server'; server: string; quality: Quality }
/** 網易雲的登入資訊。cookie 等於帳號的鑰匙：只留在這台裝置，不進備份，也不會放進任何記錄。 */
export interface Login { cookie: string; uid: string; name: string; pic?: string; by: 'qr' | 'phone' | 'cookie' }

export type MusicErrorCode = 'offline' | 'server' | 'limit' | 'login' | 'paid' | 'gone' | 'risk' | 'captcha' | 'cookie' | 'expired' | 'link' | 'short' | 'data' | 'setup' | 'format' | 'full'
export class MusicError extends Error {
  constructor(readonly code: MusicErrorCode, cause?: unknown) { super(code, { cause }) }
}
