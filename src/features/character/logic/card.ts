// 角色卡的預設值和小工具。舊資料少的欄位在讀取時補上。
import type { CharCard, CardInput } from '../types'

export const emptyCard = (): CardInput => ({
  name: '', seed: 0, tagline: '', tags: [], description: '', personality: '', scenario: '', greeting: '', greetings: [],
  examples: '', systemPrompt: '', finalPrompt: '', creator: '', creatorNotes: '',
})
export const fullCard = (row: Partial<CharCard> & { id: string }): CharCard => ({ ...emptyCard(), ...row })

export function splitTags(s: string): string[] {
  return s.split(/[,，、\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 8)
}

/** 每次聊天都會送出的內容，用來估算長度。 */
export const promptText = (c: Pick<CharCard, 'name' | 'tagline' | 'description' | 'personality' | 'scenario' | 'examples' | 'systemPrompt' | 'finalPrompt'>): string =>
  [c.name, c.tagline, c.description, c.personality, c.scenario, c.examples, c.systemPrompt, c.finalPrompt].filter(Boolean).join('\n')
