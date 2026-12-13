export type Author = 'him' | 'me'

export interface SpaceComment { id: string; author: Author; text: string; time: string }

export interface SpacePost {
  id: string
  author: Author
  text: string
  /** 照片用漸層代替；沒有就是純文字 */
  photos: number[]
  time: string
  likes: number
  liked: boolean
  comments: SpaceComment[]
}

export interface SpacePerson { name: string; seed: number }

export interface SpaceProfile {
  him: SpacePerson
  me: SpacePerson
  sign: string
  visitors: number
}
