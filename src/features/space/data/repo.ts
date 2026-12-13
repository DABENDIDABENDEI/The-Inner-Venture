import type { SpaceComment, SpacePost, SpaceProfile } from '../types'

export interface SpaceRepo {
  profile(): Promise<SpaceProfile>
  feed(): Promise<SpacePost[]>
  get(id: string): Promise<SpacePost | undefined>
  publish(text: string, photos: number[]): Promise<SpacePost>
  toggleLike(id: string): Promise<SpacePost>
  comment(id: string, text: string): Promise<SpaceComment>
  /** 等他回你的留言（真的版本會去問 AI） */
  awaitReply(id: string): Promise<SpaceComment>
  remove(id: string): Promise<void>
}
