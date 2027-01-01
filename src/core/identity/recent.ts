import { isUsable, loadRepo } from '@/core/feature'

export interface RecentChat { characterId?: string; personaId?: string }
interface Thread { contact: RecentChat; last?: { at: number } }

const threads = async (): Promise<Thread[]> => (isUsable('chat') ? (await loadRepo<{ listThreads(): Promise<Thread[]> }>('chat')).listThreads() : [])

/** 每位角色（或你的每個身分）上次聊天的時間。 */
export async function talkTimes(by: keyof RecentChat = 'characterId'): Promise<Map<string, number>> {
  const times = new Map<string, number>()
  for (const { contact, last } of await threads()) {
    const id = contact[by]
    if (id) times.set(id, Math.max(times.get(id) ?? 0, last?.at ?? 0))
  }
  return times
}

/** 所有對話，最近說過話的在前（不看置頂）。 */
export async function recentChats(): Promise<RecentChat[]> {
  return [...await threads()].sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0)).map((r) => r.contact)
}
