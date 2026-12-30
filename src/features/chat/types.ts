import type { GroupMember, MemoryItem } from '@/core/prompt'
import type { ShareCard, TalkCall, TalkEvent, TalkQuote, TalkSticker, TalkVoice } from '@/core/feature'
import type { LinkChoices } from '@/core/links'
import type { AgentStep } from '@/core/agent'

/** 他怎麼看你們現在的關係。由他自己寫；past 是以前寫過的，舊的在前。 */
export interface Bond { name: string; feeling: string; at: number; past?: { name: string; at: number }[] }
/** 他現在的心情。name 是短短的心情（可以帶 emoji），line 是心情語。 */
export interface Mood { name: string; line: string; at: number }
/** 群裡的一位。名字、頭像在讀出時照角色卡換上；存著的那份留給角色卡被刪掉以後用。 */
export interface Member extends GroupMember { seed: number; avatarId?: string }
/** 群聊誰說話：free 想說才說，each 每人都說，called 被 @ 才說。 */
export const TALKS = ['free', 'each', 'called'] as const
export type Talk = (typeof TALKS)[number]
export const CUE_LEVELS = ['off', 'some', 'often'] as const
export type CueLevel = (typeof CUE_LEVELS)[number]
export type StatusKind = 'status' | 'mood' | 'line' | 'days' | 'custom'
/** 名字下面那一行：平常輪流顯示哪些、幾秒換一次（0＝他更新時才換）、回覆時寫什麼。custom、typing 一行一句。 */
export interface StatusBar { show: StatusKind[]; custom: string; typing: string; every: number }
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
  /** 每幾則自動整理一次記憶，0 是關閉。沒設過是 50。 */
  memoryEvery?: number
  /** 自動整理到哪一則的時間。 */
  tidied?: number
  mood?: Mood
  /** 沒設過就用所有對話共用的那份。 */
  statusBar?: StatusBar
  /** 替你想的回覆。for 是當時的最後一則訊息，之後又有人說話就過期。 */
  ideas?: { for: string; list: string[] }
  bond?: Bond
  notes?: Note[]
  /** 和其他 App 的關聯開關，沒記的照功能預設。 */
  links?: LinkChoices
  pinned?: boolean
  /** 拉黑。until 是解除的時間，沒有就是還在拉黑。照角色算，同一位角色的每段對話都一樣。 */
  block?: { at: number; until?: number }
  /** 角色多久會自己來找你一次（有事發生時）。沒設過是 some。 */
  cues?: CueLevel
  /** 有就是群聊（這時沒有 characterId）。nickname 是群名。 */
  members?: Member[]
  /** 離開的成員，以前說過的話還要顯示是誰。 */
  left?: Member[]
  talk?: Talk
  /** 成員記不記得自己和你的私聊。沒設過是記得。 */
  recall?: boolean
  /** Agent 模式：可以先用工具查清楚、分好幾步做完一件事。 */
  agent?: boolean
  /** 陪伴從哪天算起。第一次說話時記下來，清空記錄也留著；你可以自己改。 */
  since?: number
}
export type ContactPatch = Partial<Pick<ChatContact, 'status' | 'mood' | 'ideas' | 'statusBar' | 'nickname' | 'portraitId' | 'presetId' | 'memory' | 'memoryItems' | 'memoryEvery' | 'tidied' | 'bond' | 'notes' | 'links' | 'pinned' | 'since' | 'cues' | 'talk' | 'recall' | 'agent'>>
/** who、event：群聊的最後一則是誰說的、發生了什麼。 */
export interface ChatLast { text: string; at: number; image?: boolean; sticker?: string; voice?: boolean; call?: boolean; who?: string; event?: TalkEvent }
export interface ChatThread { contact: ChatContact; last?: ChatLast; unread: number }
/** by：me 是你，其他是角色 id。 */
export interface Star { by: string; at: number }
export interface ChatMessage {
  id: string; from: 'me' | 'them'; text: string; at: number
  state?: 'sent' | 'read'
  /** 同一次回覆拆成的幾個氣泡共用一個。重新生成時整批換掉。 */
  turn?: string
  /** 群聊裡是哪一位說的。 */
  who?: string
  /** 不是說話，是發生了一件事（拍一拍、改群名、進群、離開）。 */
  event?: TalkEvent
  /** 這句是在回哪一句。 */
  quote?: TalkQuote
  /** 語音訊息，text 是說的內容。 */
  voice?: TalkVoice
  /** 通話記錄，沒有 text。 */
  call?: TalkCall
  /** 表情包。自己上傳的圖在 imageId。 */
  sticker?: TalkSticker
  imageId?: string
  share?: ShareCard
  /** 他在這次回覆順手做的事（發了動態、寫了備忘錄……）。 */
  did?: string[]
  /** 聊到這裡時自動記下的事，只給你看。 */
  kept?: string[]
  /** 誰收藏了這句、什麼時候。 */
  stars?: Star[]
  /** Agent 模式：說完這句之後用了哪些工具。 */
  steps?: AgentStep[]
  /** 他主動來找你說的。 */
  cue?: boolean
}
export type NewMessage = Omit<ChatMessage, 'id' | 'at'>
