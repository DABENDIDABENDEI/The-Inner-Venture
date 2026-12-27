import type { MemoryItem } from '@/core/prompt'
import type { ShareCard } from '@/core/feature'
import type { LinkChoices } from '@/core/links'

/** 他怎麼看你們現在的關係。由他自己寫；past 是以前寫過的，舊的在前。 */
export interface Bond { name: string; feeling: string; at: number; past?: { name: string; at: number }[] }
/** 你們的小本子裡的一件事。 */
export interface Note { id: string; text: string; by: 'him' | 'me'; at: number; done?: boolean }

/** 一段對話。角色的名字、頭像、人設都不存在這裡，讀出時照 characterId 的角色卡換上。 */
export interface ChatContact {
  id: string; name: string; seed: number; status: string; avatarId?: string
  /** 綁定的角色卡。群聊沒有。 */
  characterId?: string
  /** 你給他的備註名，只影響顯示。 */
  nickname?: string
  portraitId?: string
  /** 你在這段對話裡是誰。開始聊的時候就記下來，之後在別處換身分也不會變。 */
  personaId?: string
  /** 用哪組提示詞；沒選就跟著目前使用中的。 */
  presetId?: string
  /** 他記得的事。 */
  memory?: string
  memoryItems?: MemoryItem[]
  bond?: Bond
  notes?: Note[]
  /** 和其他 App 的關聯開關，沒記的照功能預設。 */
  links?: LinkChoices
  pinned?: boolean
  /** 陪伴從哪天算起。第一次說話時記下來，清空記錄也留著；你可以自己改。 */
  since?: number
}
export type ContactPatch = Partial<Pick<ChatContact, 'status' | 'nickname' | 'portraitId' | 'presetId' | 'memory' | 'memoryItems' | 'bond' | 'notes' | 'links' | 'pinned' | 'since'>>
export interface ChatLast { text: string; at: number; image?: boolean }
export interface ChatThread { contact: ChatContact; last?: ChatLast; unread: number }
export interface ChatMessage {
  id: string; from: 'me' | 'them'; text: string; at: number
  state?: 'sent' | 'read'
  /** 同一次回覆拆成的幾個氣泡共用一個。重新生成時整批換掉。 */
  turn?: string
  imageId?: string
  share?: ShareCard
  /** 他在這次回覆順手做的事（發了動態、寫了備忘錄……）。 */
  did?: string[]
}
export type NewMessage = Omit<ChatMessage, 'id' | 'at'>
