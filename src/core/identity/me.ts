// 「我是誰」。每段對話記得你用哪個身分，換身分只影響那一段；
// 其他有他在的地方，用的是他認識的那個你；沒有他在的地方（空間、新朋友），用「現在的我」。
import { isUsable, loadRepo } from '@/core/feature'
import { recentChats, type RecentChat } from './recent'

/** 範例資料裡的「我」。 */
export const SAMPLE_ME = 'u1'
export interface Me { id: string; name: string; nickname: string; bio: string; seed: number; avatarId?: string; tags?: string[]; pinned?: boolean; at?: number }
export interface MeList { items: Me[]; activeId: string }

/** 他怎麼叫你：暱稱優先。 */
export const callMe = (me?: Me): string => me?.nickname || me?.name || 'User'

const repo = () => loadRepo<{ list(): Promise<MeList>; setActive(id: string): Promise<void> }>('persona')
export const listMe = async (): Promise<MeList> => (isUsable('persona') ? (await repo()).list() : { items: [], activeId: '' })

/** 對話自己記的 → 上次和他聊天時的 → 現在的我。 */
export function pickMe({ items, activeId }: MeList, chat: RecentChat, chats: RecentChat[]): Me | undefined {
  const find = (id?: string): Me | undefined => items.find((p) => p.id === id)
  const known = chat.characterId ? chats.filter((c) => c.characterId === chat.characterId).map((c) => find(c.personaId)).find(Boolean) : undefined
  return find(chat.personaId) ?? known ?? find(activeId) ?? items[0]
}

/** 現在的我。 */
export const getMe = async (): Promise<Me | undefined> => pickMe(await listMe(), {}, [])
export async function setMe(id: string): Promise<void> { await (await repo()).setActive(id) }

/** 在這段對話裡（或只給 characterId：在他面前）的我。 */
export async function meFor(chat: RecentChat): Promise<Me | undefined> {
  const [list, chats] = await Promise.all([listMe(), recentChats()])
  return pickMe(list, chat, chats)
}
