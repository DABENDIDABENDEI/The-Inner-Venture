// 把組好的訊息變成各家 API 要的請求內容。純函式，方便測試。
import type { AiMessage, ApiProfile } from './types'

type Json = Record<string, unknown>

/** Claude 4.7 以後的模型送溫度會被拒絕，只有較舊的可以送。 */
export const claudeTakesSampling = (model: string): boolean => /claude-(3|[a-z]+-4-(?:[0-6](?!\d)|\d{8}))/.test(model)

function openAiContent(m: AiMessage): unknown {
  if (!m.images?.length) return m.content
  return [{ type: 'text', text: m.content }, ...m.images.map((url) => ({ type: 'image_url', image_url: { url } }))]
}

function claudeContent(m: AiMessage): Json[] {
  const images = (m.images ?? []).flatMap((url) => {
    const hit = /^data:([^;]+);base64,(.+)$/.exec(url)
    return hit ? [{ type: 'image', source: { type: 'base64', media_type: hit[1], data: hit[2] } }] : []
  })
  return [...images, { type: 'text', text: m.content }]
}

/** Claude：開頭的系統內容放 system，中間的系統內容改成使用者那邊的備註；頭尾都要是使用者。 */
export function claudeMessages(messages: AiMessage[]): { system: string; messages: { role: 'user' | 'assistant'; content: Json[] }[] } {
  const first = messages.findIndex((m) => m.role !== 'system')
  const split = first < 0 ? messages.length : first
  const out: { role: 'user' | 'assistant'; content: Json[] }[] = []
  const push = (role: 'user' | 'assistant', content: Json[]): void => {
    const last = out.at(-1)
    if (last?.role === role) last.content.push(...content)
    else out.push({ role, content })
  }
  for (const m of messages.slice(split)) {
    if (m.role === 'system') push('user', [{ type: 'text', text: `<system_note>\n${m.content}\n</system_note>` }])
    else push(m.role, claudeContent(m))
  }
  if (out[0]?.role !== 'user') out.unshift({ role: 'user', content: [{ type: 'text', text: '…' }] })
  if (out.at(-1)?.role !== 'user') out.push({ role: 'user', content: [{ type: 'text', text: '…' }] })
  return { system: messages.slice(0, split).map((m) => m.content).join('\n\n'), messages: out }
}

export function requestBody(p: ApiProfile, messages: AiMessage[]): Json {
  const { params } = p
  const base: Json = { model: p.model, max_tokens: params.maxTokens, stream: params.stream }
  if (p.provider === 'claude') {
    const { system, messages: list } = claudeMessages(messages)
    const body: Json = { ...base, messages: list, ...(system ? { system } : {}) }
    if (!claudeTakesSampling(p.model)) return { ...body, output_config: { effort: 'low' } }
    // 溫度和 top_p 只能擇一。
    if (params.useTemperature) body.temperature = Math.min(1, params.temperature)
    else if (params.useTopP) body.top_p = params.topP
    return body
  }
  return {
    ...base,
    messages: messages.map((m) => ({ role: m.role, content: openAiContent(m) })),
    ...(params.useTemperature ? { temperature: params.temperature } : {}),
    ...(params.useTopP ? { top_p: params.topP } : {}),
  }
}

/** 串流的一行 data 裡多出來的文字和結束原因，兩種格式都認得。 */
export function readChunk(raw: string): { text?: string; stop?: string; error?: string } {
  let d: {
    type?: string; delta?: { type?: string; text?: string; stop_reason?: string }; error?: { message?: string }
    choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[]
  }
  try { d = JSON.parse(raw) } catch { return {} }
  if (d.error) return { error: d.error.message ?? 'error' }
  if (d.type === 'content_block_delta') return { text: d.delta?.type === 'text_delta' ? d.delta.text : undefined }
  if (d.type === 'message_delta') return { stop: d.delta?.stop_reason }
  const choice = d.choices?.[0]
  return { text: choice?.delta?.content ?? undefined, stop: choice?.finish_reason ?? undefined }
}

/** 不串流時的完整回覆。Claude 的第一段可能是思考，要找文字那幾段。 */
export function readWhole(data: unknown): { text: string; stop?: string } {
  const d = data as {
    content?: { type?: string; text?: string }[]; stop_reason?: string
    choices?: { message?: { content?: string | null }; finish_reason?: string }[]
  }
  if (Array.isArray(d?.content)) return { text: d.content.map((b) => b.text ?? '').join(''), stop: d.stop_reason }
  return { text: d?.choices?.[0]?.message?.content ?? '', stop: d?.choices?.[0]?.finish_reason }
}
