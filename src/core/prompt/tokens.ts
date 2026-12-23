import type { PromptLine } from './types'

/** 粗估 token 數：中文一字約一個，英文四個字母約一個。 */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length
  return cjk + Math.ceil((text.length - cjk) / 4)
}

/** 太長時從最舊的聊天記錄開始拿掉。設定、世界書和最新一則一定留著。 */
export function fitLines(lines: PromptLine[], budget: number): { lines: PromptLine[]; dropped: number } {
  let total = lines.reduce((n, l) => n + estimateTokens(l.content), 0)
  const history = lines.filter((l) => l.historyId)
  const drop = new Set<PromptLine>()
  for (const line of history.slice(0, -1)) {
    if (total <= budget) break
    drop.add(line)
    total -= estimateTokens(line.content)
  }
  return { lines: lines.filter((l) => !drop.has(l)), dropped: drop.size }
}
