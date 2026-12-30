// 模型怎麼說「我要用這個工具」。用文字標記，不靠各家 API 的 function calling，所以哪個模型、哪個中轉都能用。
// 之後要接原生的，換掉這個檔案的三個函式就好，迴圈和工具都不用動。
import { looseJson } from '@/core/ai'
import { wording } from '@/core/wording'
import type { AgentTool, Call } from './types'

const CALL = /<call\s+tool\s*=\s*["“”']?([\w-]+)["“”']?\s*>([\s\S]*?)<\/call>/gi
/** 沒關起來的、寫到一半的都先藏著。 */
const OPEN = /<call\b[\s\S]*$|<c?a?l?l?$/i

const words = (v: unknown): string => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v))

function readInput(body: string): Record<string, string> | undefined {
  const text = body.trim()
  if (!text) return {}
  const data = looseJson(text)
  if (!Object.keys(data).length && !/^\{\s*\}$/.test(text)) return
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, words(v)]).filter(([, v]) => v))
}

export function readCalls(raw: string): Call[] {
  return [...raw.matchAll(CALL)].map((m) => {
    const input = readInput(m[2])
    return { tool: m[1], input: input ?? {}, at: m.index, ...(input ? {} : { broken: true }) }
  })
}
/** 給人看的部分。 */
export const hideCalls = (raw: string): string => raw.replace(CALL, '').replace(OPEN, '')

export const describeTools = (tools: AgentTool[], user: string): string => tools.map((x) => {
  const args = x.input.map((name) => `"${name.replace('?', '')}"${name.endsWith('?') ? '?' : ''}`).join(', ')
  return `- ${x.name} {${args}} ${wording(x.guide, { user })}`
}).join('\n')
