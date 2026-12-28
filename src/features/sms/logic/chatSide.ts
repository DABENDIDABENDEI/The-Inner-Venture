// 對話那邊的狀況：最近一次說話是什麼時候、有沒有被拉黑。
import { isUsable, loadRepo } from '@/core/feature'

export interface ChatSide { at: number; shutAt?: number }
interface ChatSource {
  listThreads(): Promise<{ contact: { characterId?: string; block?: { at: number; until?: number } }; last?: { at: number } }[]>
  setBlocked(characterId: string, on: boolean): Promise<void>
}
const source = (): Promise<ChatSource> => loadRepo<ChatSource>('chat')

/** 照角色 id 查。沒聊過的不在裡面。 */
export async function chatSides(): Promise<Map<string, ChatSide>> {
  const sides = new Map<string, ChatSide>()
  if (!isUsable('chat')) return sides
  for (const { contact: { characterId, block }, last } of await (await source()).listThreads()) {
    if (!characterId) continue
    const side = sides.get(characterId)
    sides.set(characterId, { at: Math.max(last?.at ?? 0, side?.at ?? 0), shutAt: side?.shutAt ?? (block && !block.until ? block.at : undefined) })
  }
  return sides
}
export const freeInChat = async (characterId: string): Promise<void> => (await source()).setBlocked(characterId, false)
