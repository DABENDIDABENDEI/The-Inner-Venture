// 提示詞區塊的排序和預覽：上下移動、組出最後送給模型的文字（只算開著的）。
import type { PromptBlock } from '../types'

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

/** 粗估 token 數：中文一字約一個，英文四個字母約一個。 */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length
  const rest = text.replace(/[㐀-鿿]/g, '').length
  return cjk + Math.ceil(rest / 4)
}
