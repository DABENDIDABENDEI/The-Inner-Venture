// 從角色卡拿開場白。卡片只讀，聊天不改它。
import { isUsable, loadRepo } from '@/core/feature'

interface Card { name: string; greeting: string; greetings?: string[] }

/** 第一句和其他備選，空的不算。 */
export async function greetingsOf(characterId?: string): Promise<string[]> {
  if (!characterId || !isUsable('character')) return []
  const card = await (await loadRepo<{ get(id: string): Promise<Card | undefined> }>('character')).get(characterId)
  return card ? [card.greeting, ...(card.greetings ?? [])].filter((g) => g?.trim()) : []
}
