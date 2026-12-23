export type Author = 'him' | 'me'

export interface SpacePerson { name: string; seed: number; avatarId?: string }
/** 誰寫的只存 ID，名字和頭像讀出時照角色卡或使用者身分填進 who。 */
interface Written { id: string; author: Author; characterId?: string; personaId?: string; text: string; time: string; at?: number }
export interface SpaceComment extends Written { who: SpacePerson }

export interface SpacePost extends Written {
  /** 照片用漸層代替；沒有就是純文字 */
  photos: number[]
  /** 發的時候叫了誰來看。 */
  asks?: string[]
  likes: number
  liked: boolean
  comments: SpaceComment[]
  who: SpacePerson
}
export type StoredComment = Written
export type StoredPost = Omit<SpacePost, 'who' | 'comments'> & { comments: StoredComment[] }

export interface SpaceProfile {
  /** 現在的我。空間是你現在這個身分的主頁。 */
  me: SpacePerson & { id: string }
  sign: string
  visitors: number
}
