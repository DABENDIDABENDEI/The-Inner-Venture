import type { PromptPreset } from '../types'

export interface PromptsRepo {
  /** names：照介面語言顯示的名稱，給別的功能列選單用。 */
  list(): Promise<{ presets: PromptPreset[]; activeId: string; names: Record<string, string> }>
  savePreset(p: PromptPreset): Promise<void>
  /** 以某一組為底另存一組，回傳新的 ID。 */
  copyPreset(id: string, name: string): Promise<string>
  /** 至少留一組。 */
  removePreset(id: string): Promise<void>
  /** 內建的那兩組換回原本的內容，名字留著。 */
  restore(id: string): Promise<void>
  setActive(id: string): Promise<void>
}
