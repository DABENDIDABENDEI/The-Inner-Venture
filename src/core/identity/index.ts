import { isUsable, loadRepo } from '@/core/feature'
import { pickMain } from './main'

export { SAMPLE_CHARACTER, callMe, getMe, mainCharacterId, pickMain, setMainCharacter, type Me } from './main'

export interface CharacterSummary { id: string; name: string; seed: number; avatarId?: string }
export interface ChatSummary { id: string; name: string; characterId?: string }
interface Contact extends ChatSummary { seed: number; avatarId?: string; nickname?: string }

export async function listCharacters(): Promise<CharacterSummary[]> {
  if (!isUsable('character')) return []
  const repo = await loadRepo<{ list(): Promise<CharacterSummary[]> }>('character')
  return (await repo.list()).map(({ id, name, seed, avatarId }) => ({ id, name, seed, avatarId }))
}

export const getMainCharacter = async (): Promise<CharacterSummary | undefined> => pickMain(await listCharacters())

/** 只用明確的角色 ID。允許聯絡人在自己的功能中使用暱稱或獨立頭像。 */
export function resolveIdentity<T extends Contact>(contact: T, characters: CharacterSummary[]): T & Contact {
  const card = characters.find((c) => c.id === contact.characterId)
  return {
    ...contact,
    name: contact.nickname?.trim() || card?.name || contact.name,
    seed: card?.seed ?? contact.seed,
    avatarId: contact.avatarId ?? card?.avatarId,
  }
}

export async function listChats(): Promise<ChatSummary[]> {
  if (!isUsable('chat')) return []
  const repo = await loadRepo<{ listThreads(): Promise<{ contact: ChatSummary }[]> }>('chat')
  return (await repo.listThreads()).map(({ contact: { id, name, characterId } }) => ({ id, name, characterId }))
}

export type Binding = { kind: 'global' } | { kind: 'characters' | 'chats'; ids: string[] }

/** 群聊沒有單一角色 ID，不能因為成員在場就套用其私人世界書。 */
export function matchesBinding(binding: Binding, chat: ChatSummary, characters: CharacterSummary[]): boolean {
  if (binding.kind === 'global') return true
  if (binding.kind === 'chats') return binding.ids.includes(chat.id)
  return !!chat.characterId && binding.ids.includes(chat.characterId) && characters.some((c) => c.id === chat.characterId)
}
