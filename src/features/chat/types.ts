export interface ChatContact { id: string; name: string; seed: number; status: string; pinned?: boolean; characterId?: string; avatarId?: string }
export interface ChatThread { contact: ChatContact; last: string; time: string; unread: number }
export interface ChatMessage { id: string; from: 'me' | 'them'; text: string; time: string; day: string; state?: 'sending' | 'sent' | 'read' | 'error' }
