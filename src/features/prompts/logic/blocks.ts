// 提示詞區塊的排序和預覽：上下移動、組出最後送給模型的文字（只算開著的）。
import { SLOTS } from '@/core/prompt'
import type { PromptBlock } from '../types'

/** 內容裡可以用的變數，按常用程度排。 */
export const VARIABLES = ['char', 'user', 'char_card', 'worldbook', 'persona', 'history', ...SLOTS]

export function move<T>(list: T[], index: number, step: -1 | 1): T[] {
  const to = index + step
  if (to < 0 || to >= list.length) return list
  const out = [...list]
  const [x] = out.splice(index, 1)
  out.splice(to, 0, x)
  return out
}

export function assemble(blocks: PromptBlock[]): string {
  return blocks.filter((b) => b.on && b.text.trim()).map((b) => `[${b.role}] ${b.text.trim()}`).join('\n\n')
}

export { estimateTokens } from '@/core/prompt'
