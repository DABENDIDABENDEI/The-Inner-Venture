export type BlockRole = 'system' | 'user' | 'assistant'
export interface PromptBlock { id: string; title: string; role: BlockRole; text: string; on: boolean }
export interface PromptPreset { id: string; name: string; blocks: PromptBlock[] }
