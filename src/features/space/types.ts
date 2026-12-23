import type { ShareCard } from '@/core/feature'

export type Author = 'him' | 'me' | 'passer'
/** 誰：只存 ID，名字和頭像讀出時照角色卡、使用者身分、路人名單填進 who。 */
export interface Someone { author: Author; characterId?: string; personaId?: string; passerId?: string }
export interface SpacePerson { name: string; seed: number; avatarId?: string }

/** 範例資料直接寫好 time；真的發的用 at。at 在未來＝還沒到，畫面先不顯示。 */
interface Written extends Someone { id: string; text: string; time: string; at?: number }
export interface SpaceComment extends Written {
  who: SpacePerson
  /** 回覆哪一則留言。 */
  replyTo?: string
}

export const MOODS = ['joy', 'love', 'miss', 'hope', 'blank', 'sleepy', 'sad', 'angry'] as const
export type Mood = (typeof MOODS)[number]
export const PAPERS = ['rose', 'lemon', 'mint', 'lilac', 'night'] as const
export type Paper = (typeof PAPERS)[number]

/** 動態的內容。角色和路人沒有真的照片，用 scenes 寫畫面裡有什麼，照文字配一張小插圖。 */
export interface PostContent {
  text: string
  /** 舊資料的圖，只有編號。 */
  photos: number[]
  /** 你自己的照片。 */
  images?: string[]
  scenes?: string[]
  mood?: Mood
  place?: string
  /** 只有文字時的便箋底色。 */
  paper?: Paper
  /** 附上的歌、隨筆……，和分享到聊天的是同一種卡。 */
  card?: ShareCard
  /** 路人動態的分類。 */
  topic?: string
}
/** 路人的喜歡：從 from 開始，在 over 毫秒內慢慢加到 n。 */
export interface Crowd { n: number; from: number; over: number }
export interface SpacePost extends Written, PostContent {
  likes: number
  liked: boolean
  /** 看得到名字的喜歡。 */
  likers?: (Someone & { who: SpacePerson })[]
  crowd?: Crowd
  pinned?: boolean
  /** 發的時候叫了誰來看。 */
  asks?: string[]
  comments: SpaceComment[]
  who: SpacePerson
}
export type StoredComment = Omit<SpaceComment, 'who'>
export type StoredPost = Omit<SpacePost, 'who' | 'comments' | 'likers'> & { comments: StoredComment[]; likers?: Someone[] }
export type NewPost = Someone & PostContent & Partial<Pick<StoredPost, 'at' | 'asks' | 'crowd'>>
export type NewComment = Someone & Pick<StoredComment, 'text' | 'at' | 'replyTo'> & { id?: string }

/** 路人。關注過或常來的會被記得，之後還會再出現。 */
export interface Passer { id: string; name: string; bio: string; seed: number; followed?: boolean; blocked?: boolean }

export interface Visit extends Someone { at: number }
/** 每個身分有自己的主頁。 */
export interface StoredHome { id: string; sign: string; cover: number; coverId?: string; visitors: number; visits: Visit[] }
export interface SpaceHome extends Omit<StoredHome, 'visits'> {
  me: SpacePerson & { id: string }
  /** 新的在前。 */
  visits: (Visit & { who: SpacePerson })[]
}
export type HomePatch = Partial<Pick<StoredHome, 'sign' | 'cover' | 'coverId'>>
