export type Role = 'system' | 'user' | 'assistant'
export type Position = 'prompt' | 'beforeCard' | 'afterCard' | 'beforeChat' | 'depth'
export interface EntrySettings {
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
/** card_system＝卡片自帶的系統提示、card_final＝放在聊天記錄之後的最後指示。 */
export type SlotName = 'card_system' | 'examples' | 'memory' | 'life' | 'time' | 'abilities' | 'card_final'
export type Variables = { char: string; user: string; char_card: string; persona: string } & Partial<Record<SlotName, string>>
export interface PromptContext {
  chatId: string
  /** 用了哪一組提示詞（顯示用）。 */
  preset?: string
  history: HistoryLine[]
  blocks: TemplateBlock[]
  entries: EntryRule[]
  variables: Variables
}

export type Reason = 'always' | 'keyword' | 'recursive' | 'duration' | 'cooldown' | 'probability' | 'unmatched' | 'noSlot' | 'empty'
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
  slot?: SlotName
  decision?: Decision
  historyId?: string
}
