// 拉黑：他在這裡發不了訊息，解除後幾天內還記得。
import type { ChatContact } from '../types'

const REMEMBER = 3 * 86_400_000
export const isBlocked = (contact?: Pick<ChatContact, 'block'>): boolean => !!contact?.block && !contact.block.until
/** 還在拉黑，或剛解除不久。 */
export const recentBlock = ({ block }: Pick<ChatContact, 'block'>, now = Date.now()): ChatContact['block'] =>
  (block && now - (block.until ?? now) < REMEMBER ? block : undefined)
