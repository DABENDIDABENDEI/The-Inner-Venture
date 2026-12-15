// 提供者的預設端點和常用模型（還沒拉取模型清單時給人選）。
import type { Provider } from './types'

export interface ProviderInfo { id: Provider; name: string; endpoint: string; models: string[] }

export const PROVIDERS: ProviderInfo[] = [
  { id: 'openai', name: 'OpenAI', endpoint: 'https://api.openai.com/v1', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini'] },
  { id: 'claude', name: 'Claude', endpoint: 'https://api.anthropic.com/v1', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] },
  { id: 'gemini', name: 'Gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['gemini-2.5-pro', 'gemini-2.5-flash'] },
  { id: 'openrouter', name: 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1', models: [] },
  { id: 'custom', name: '', endpoint: '', models: [] },
]

export const providerInfo = (id: Provider): ProviderInfo => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[PROVIDERS.length - 1]

/** 網址只留主機名稱，給清單上顯示用。 */
export function endpointHost(endpoint: string): string {
  if (!endpoint) return ''
  try {
    return new URL(endpoint).host || endpoint
  } catch {
    return endpoint.length > 32 ? `${endpoint.slice(0, 32)}…` : endpoint
  }
}

/** 密鑰只露頭尾。 */
export function maskKey(key: string): string {
  if (!key) return ''
  return key.length <= 8 ? `…${key.slice(-2)}` : `${key.slice(0, 4)}…${key.slice(-4)}`
}

/** 從一段貼上的文字找出端點和密鑰：「端點：…」「key=…」，或直接是網址和 sk- 開頭的字串。 */
export function parseEndpointAndKey(raw: string): { endpoint?: string; apiKey?: string } {
  const out: { endpoint?: string; apiKey?: string } = {}
  for (const line of raw.split(/\r?\n+/).map((l) => l.trim()).filter(Boolean)) {
    const ep = /^(?:端点|端點|endpoint|url|base[_\s-]*url|api[_\s-]*url)\s*[:：=]\s*(.+)$/i.exec(line)
    if (ep && !out.endpoint) { out.endpoint = ep[1].trim(); continue }
    const k = /^(?:密钥|密鑰|金鑰|key|api[_\s-]*key|token)\s*[:：=]\s*(.+)$/i.exec(line)
    if (k && !out.apiKey) out.apiKey = k[1].trim()
  }
  out.endpoint ??= raw.match(/https?:\/\/[^\s"'<>]+/i)?.[0].trim()
  out.apiKey ??= raw.match(/(?:Bearer\s+)?(sk-[\w-]{16,}|pst-[\w-]{16,}|[\w-]{32,})/)?.[1].trim()
  return out
}
