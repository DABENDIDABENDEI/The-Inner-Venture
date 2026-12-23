import type { HomePatch, NewComment, NewPost, Passer, Someone, SpaceHome, SpacePost, Visit } from '../types'

/** 只管資料。誰會來、說什麼在 logic/life.ts。寫入後都會發 space:changed。 */
export interface SpaceRepo {
  /** 現在這個身分的主頁。 */
  home(): Promise<SpaceHome>
  saveHome(patch: HomePatch): Promise<void>
  /** 全部的動態，包含還沒到時間的；畫面用 asOf(posts, now) 過濾。不看的路人已經拿掉。 */
  feed(): Promise<SpacePost[]>
  get(id: string): Promise<SpacePost | undefined>
  /** 路人名單，不含不看的。 */
  passers(): Promise<Passer[]>
  add(posts: (NewPost & { comments?: NewComment[]; likes?: number })[]): Promise<string[]>
  comment(id: string, comments: NewComment[]): Promise<string[]>
  removeComment(id: string, commentId: string): Promise<void>
  toggleLike(id: string): Promise<void>
  /** 別人的喜歡：看得到名字的，和慢慢增加的路人數。 */
  cheer(id: string, by: Someone[], crowd?: number): Promise<void>
  togglePin(id: string): Promise<void>
  remove(id: string): Promise<void>
  /** 照暱稱找路人，沒有的就認識一下。暱稱是「不看」的人時不會出現在結果裡。 */
  meet(list: { name: string; bio?: string }[]): Promise<Passer[]>
  follow(id: string, on: boolean): Promise<void>
  block(id: string): Promise<void>
  /** 記下誰來過某個身分的主頁。 */
  visit(personaId: string, visits: Visit[]): Promise<void>
  /** 太久以前、沒人理的路人動態清掉。 */
  tidy(): Promise<void>
}
