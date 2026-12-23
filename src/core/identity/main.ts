// 「主要的他」：空間、番茄鐘、他的手機這些只有一個「他」的地方，都跟著這張角色卡。
// 「我」：使用者功能裡目前使用的身分。
import { ref } from 'vue'
import { isUsable, loadRepo } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import type { CharacterSummary } from './index'

/** 範例資料裡的「他」。功能的範例內容只屬於這張卡。 */
export const SAMPLE_CHARACTER = 'c1'
export const mainCharacterId = ref<string>(readSetting('identity.main', SAMPLE_CHARACTER))

export function setMainCharacter(id: string): void {
  mainCharacterId.value = id
  writeSetting('identity.main', id)
}

/** 選的那張不在了就用第一張。 */
export const pickMain = (cards: CharacterSummary[]): CharacterSummary | undefined => cards.find((c) => c.id === mainCharacterId.value) ?? cards[0]

export interface Me { id: string; name: string; nickname: string; bio: string; seed: number }

/** 他怎麼叫你：暱稱優先。 */
export const callMe = (me?: Me): string => me?.nickname || me?.name || 'User'

export async function getMe(personaId?: string): Promise<Me | undefined> {
  if (!isUsable('persona')) return
  const { items, activeId } = await (await loadRepo<{ list(): Promise<{ items: Me[]; activeId: string }> }>('persona')).list()
  return items.find((p) => p.id === personaId) ?? items.find((p) => p.id === activeId) ?? items[0]
}
