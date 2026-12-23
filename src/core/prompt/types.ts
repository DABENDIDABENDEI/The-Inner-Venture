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

export interface HistoryLine { id: string; role: 'user' | 'assistant'; content: string }
export interface TemplateBlock { title: string; role: Role; text: string; on: boolean }
export interface PromptContext {
  chatId: string
  history: HistoryLine[]
  blocks: TemplateBlock[]
  entries: EntryRule[]
  variables: { char: string; user: string; char_card: string; persona: string }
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
  decision?: Decision
  historyId?: string
}
