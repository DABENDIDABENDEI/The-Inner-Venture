// 收藏的訊息：誰收藏了哪些。你和角色分開記，同一句可以兩個人都收藏。純函式。
import type { ChatMessage, Star } from '../types'

/** 你收藏的記成這個。 */
export const MINE = 'me'
const starOf = (m: Pick<ChatMessage, 'stars'>, by: string): Star | undefined => m.stars?.find((s) => s.by === by)
export const starredBy = (m: Pick<ChatMessage, 'stars'>, by = MINE): boolean => !!starOf(m, by)
/** 這個人收藏的，最近收藏的在前。 */
export const starsOf = (messages: ChatMessage[], by: string): ChatMessage[] =>
  messages.filter((m) => starredBy(m, by)).sort((a, b) => starOf(b, by)!.at - starOf(a, by)!.at)
