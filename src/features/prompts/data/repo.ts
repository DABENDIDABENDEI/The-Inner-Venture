import type { PromptPreset } from '../types'

export interface PromptsRepo {
  list(): Promise<{ presets: PromptPreset[]; activeId: string }>
  savePreset(p: PromptPreset): Promise<void>
  setActive(id: string): Promise<void>
}
