// 和 API 說話的最小功能：拉模型清單、測試連線。Claude 走自己的格式，其他都走 OpenAI 相容格式。
import { labeled } from '@/core/i18n'
import type { ApiProfile } from './types'
import { readWhole } from './request'

export const endpointBase = (endpoint: string): string => endpoint.trim().replace(/\/+$/, '')

export function apiHeaders(p: Pick<ApiProfile, 'provider' | 'apiKey'>): Record<string, string> {
  if (p.provider === 'claude') {
    return { 'x-api-key': p.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' }
  }
  return { Authorization: `Bearer ${p.apiKey}`, 'Content-Type': 'application/json' }
}

/** 支援 OpenAI 的 {data:[{id}]}、純陣列、Gemini 的 {models:[{name}]}。 */
export function parseModelList(data: unknown): string[] {
  let ids: string[] = []
  if (Array.isArray(data)) ids = data.map((m: unknown) => (typeof m === 'string' ? m : (m as { id?: string })?.id ?? ''))
  else if (data && typeof data === 'object') {
    const obj = data as { data?: { id?: string }[]; models?: { name?: string; id?: string }[] }
    if (Array.isArray(obj.data)) ids = obj.data.map((m) => m?.id ?? '')
    else if (Array.isArray(obj.models)) ids = obj.models.map((m) => (m?.name ?? m?.id ?? '').replace(/^models\//, ''))
  }
  return [...new Set(ids.filter(Boolean))]
}

/** 有些中轉站的 Gemini 線路沒有 OpenAI 格式的模型清單，404 時改問 Gemini 原生的。 */
export function geminiModelsUrl(endpoint: string): string {
  return `${endpointBase(endpoint).replace(/\/openai$/i, '').replace(/\/v1(beta\d*)?$/i, '')}/v1beta/models?pageSize=1000`
}

export async function fetchModelIds(p: Pick<ApiProfile, 'provider' | 'apiKey' | 'endpoint'>): Promise<string[]> {
  const res = await fetch(`${endpointBase(p.endpoint)}/models`, { headers: apiHeaders(p) })
  if (res.ok) return parseModelList(await res.json()).sort((a, b) => a.localeCompare(b))
  const err = new Error(`HTTP ${res.status}`)
  if (res.status !== 404) throw err
  const alt = await fetch(geminiModelsUrl(p.endpoint), { headers: apiHeaders(p) }).catch(() => null)
  const ids = alt?.ok ? parseModelList(await alt.json()) : []
  if (!ids.length) throw err
  return ids.sort((a, b) => a.localeCompare(b))
}

/** 回覆的文字（兩種格式都認得）。 */
export const replyText = (data: unknown): string => readWhole(data).text.trim()

/** API 回的錯誤多半是 JSON，只留裡面那句話；網頁（例如閘道的錯誤頁）拿掉標籤。 */
const plain = (html: string): string => html.replace(/<(style|script)[\s\S]*?<\/\1>|<[^>]+>/g, ' ')
function said(raw: string): string {
  try {
    const d = JSON.parse(raw) as { error?: { message?: string } | string; message?: string; detail?: string }
    const inner = typeof d.error === 'string' ? d.error : d.error?.message
    return String(inner ?? d.message ?? d.detail ?? raw)
  } catch { return plain(raw) }
}
export const errorText = (raw: string): string => said(raw).replace(/\s+/g, ' ').trim().slice(0, 200)

/** 送一句「Hi」看看會不會回。成功回傳模型的回覆（最多 60 字）。 */
export async function testConnection(p: ApiProfile): Promise<string> {
  const claude = p.provider === 'claude'
  const body = { model: p.model, max_tokens: 50, messages: [{ role: 'user', content: 'Hi' }], ...(claude ? {} : { stream: false }) }
  const res = await fetch(`${endpointBase(p.endpoint)}${claude ? '/messages' : '/chat/completions'}`, { method: 'POST', headers: apiHeaders(p), body: JSON.stringify(body) })
  if (!res.ok) {
    const detail = errorText(await res.text().catch(() => ''))
    throw new Error(detail ? labeled(`HTTP ${res.status}`, detail) : `HTTP ${res.status}`)
  }
  return replyText(await res.json()).slice(0, 60)
}

/** 連不上（多半是 CORS 或網路）和 API 回錯誤分開說。 */
export const isNetworkError = (e: unknown): boolean => e instanceof TypeError
