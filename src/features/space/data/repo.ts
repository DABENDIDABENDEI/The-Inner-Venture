import type { CharacterSummary } from '@/core/identity'
import type { SpaceComment, SpacePost, SpaceProfile } from '../types'

export interface SpaceRepo {
  profile(): Promise<SpaceProfile>
  feed(): Promise<SpacePost[]>
  get(id: string): Promise<SpacePost | undefined>
  /** asks：叫哪幾位角色來看，他們會來留言。 */
  publish(text: string, photos: number[], asks: string[]): Promise<SpacePost>
  /** 角色自己發的動態。 */
  publishAs(characterId: string, text: string): Promise<void>
  toggleLike(id: string): Promise<SpacePost>
  comment(id: string, text: string): Promise<SpaceComment>
  /** 你留言之後誰會回：他自己的動態由他回；你的動態由最後留言的那位，沒有的話由你叫來看的。 */
  replier(id: string): Promise<CharacterSummary | undefined>
  /** 請這位角色在下面留一句。設定了 API 就真的去問，否則用示範句子。 */
  awaitReply(id: string, characterId: string): Promise<SpaceComment>
  remove(id: string): Promise<void>
}
