import { isUsable, loadRepo } from '@/core/feature'

export interface RecentChat { characterId?: string; personaId?: string }
interface Thread { contact: RecentChat; last?: { at: number } }

/** 所有對話，最近說過話的在前（不看置頂）。 */
export async function recentChats(): Promise<RecentChat[]> {
  if (!isUsable('chat')) return []
  const rows = await (await loadRepo<{ listThreads(): Promise<Thread[]> }>('chat')).listThreads()
  return [...rows].sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0)).map((r) => r.contact)
}
