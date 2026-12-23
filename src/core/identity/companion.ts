// 「和誰一起」：番茄鐘、音樂、日曆、他的手機這些一次只有一個「他」的地方，各自記得上次選誰。
// 沒選過就用最近聊天的那位，所以不用先設定；要換人就在那個畫面當場換。
import { readSetting, writeSetting } from '@/core/storage'
import { listCharacters, type CharacterSummary } from './characters'
import { recentChats, type RecentChat } from './recent'

export function pickCompanion(cards: CharacterSummary[], saved: string, chats: RecentChat[]): CharacterSummary | undefined {
  const find = (id?: string): CharacterSummary | undefined => cards.find((c) => c.id === id)
  return find(saved) ?? chats.map((c) => find(c.characterId)).find(Boolean) ?? cards[0]
}

/** place：功能 id。 */
export async function companionFor(place: string): Promise<CharacterSummary | undefined> {
  const [cards, chats] = await Promise.all([listCharacters(), recentChats()])
  return pickCompanion(cards, readSetting(`with.${place}`, ''), chats)
}
export const rememberCompanion = (place: string, characterId: string): void => writeSetting(`with.${place}`, characterId)
