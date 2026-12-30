import type { KeyLogic } from './keys'

export type Role = 'system' | 'user' | 'assistant'
export type Position = 'prompt' | 'beforeCard' | 'afterCard' | 'beforeChat' | 'depth'
export interface EntrySettings {
  /** 次要關鍵字：關鍵字出現後，還要符合 logic 才觸發。空的就不看。 */
  secondary: string[]
  logic: KeyLogic
  position: Position
  depth: number
  scanDepth: number
  role: Role
  priority: number
  probability: number
  recursive: boolean
  cooldown: number
  duration: number
}

export interface EntryRule extends Partial<EntrySettings> {
  id: string
  title: string
  content: string
  keys: string[]
  on: boolean
  always: boolean
  bookName?: string
  bookId?: string
}

export interface HistoryLine { id: string; role: 'user' | 'assistant'; content: string; imageId?: string }
export interface TemplateBlock { title: string; role: Role; text: string; on: boolean }
/** 線上＝拿著手機傳訊息；互動＝在同一個地方，用敘述寫。 */
export type PromptMode = 'online' | 'interact'
/** 佔位符名稱 → 內容。有哪些見 slots.ts。 */
export type Variables = { char: string; user: string } & Record<string, string | undefined>
export interface PromptContext {
  chatId: string
  /** 用了哪一組提示詞（顯示用）。 */
  preset?: string
  mode?: PromptMode
  /** 群聊：群名。char 是所有成員的名字。 */
  group?: string
  history: HistoryLine[]
  blocks: TemplateBlock[]
  entries: EntryRule[]
  variables: Variables
}

export type Reason = 'always' | 'keyword' | 'secondary' | 'recursive' | 'duration' | 'cooldown' | 'probability' | 'unmatched' | 'noSlot' | 'empty'
export interface Decision {
  entry: EntryRule & EntrySettings
  reason: Reason
  active: boolean
  key?: string
  source?: string
  remaining?: number
  actualDepth?: number
}
export interface PromptLine {
  role: Role
  content: string
  block?: string
  /** 預設組沒寫、自動補上的內容。 */
  slot?: string
  decision?: Decision
  historyId?: string
}
