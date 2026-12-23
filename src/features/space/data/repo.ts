import type { SpaceComment, SpacePost, SpaceProfile } from '../types'

export interface SpaceRepo {
  profile(): Promise<SpaceProfile>
  feed(): Promise<SpacePost[]>
  get(id: string): Promise<SpacePost | undefined>
  publish(text: string, photos: number[]): Promise<SpacePost>
  /** 角色自己發的動態。 */
  publishAs(characterId: string, text: string): Promise<void>
  toggleLike(id: string): Promise<SpacePost>
  comment(id: string, text: string): Promise<SpaceComment>
  /** 等他回你的留言：他自己的動態由他回，你的動態由主要的他回。設定了 API 就真的去問，否則用示範句子。 */
  awaitReply(id: string): Promise<SpaceComment>
  remove(id: string): Promise<void>
}
