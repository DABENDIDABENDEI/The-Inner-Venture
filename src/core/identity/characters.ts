import { isUsable, loadRepo } from '@/core/feature'

/** 範例資料裡的「他」。功能的範例內容只屬於這張卡。 */
export const SAMPLE_CHARACTER = 'c1'
export interface CharacterSummary { id: string; name: string; seed: number; avatarId?: string }

export async function listCharacters(): Promise<CharacterSummary[]> {
  if (!isUsable('character')) return []
  const repo = await loadRepo<{ list(): Promise<CharacterSummary[]> }>('character')
  return (await repo.list()).map(({ id, name, seed, avatarId }) => ({ id, name, seed, avatarId }))
}
