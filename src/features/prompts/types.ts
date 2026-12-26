import type { PromptMode } from '@/core/prompt'

export type BlockRole = 'system' | 'user' | 'assistant'
export interface PromptBlock { id: string; title: string; role: BlockRole; text: string; on: boolean }
/** mode：線上＝傳訊息，互動＝在同一個地方、用敘述寫。另存的會跟著原本那組。 */
export interface PromptPreset { id: string; name: string; mode?: PromptMode; blocks: PromptBlock[] }
