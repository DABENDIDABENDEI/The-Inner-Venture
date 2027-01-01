// 送出一段對話，拿回文字。支援串流、中途停止，錯誤分成幾種讓畫面說人話。
import { noteFailure, noteOk } from './log'
import { apiHeaders, endpointBase, errorText } from './client'
import { withLanguage } from './language'
import { readChunk, readWhole, requestBody } from './request'
import { AiError, type AiMessage, type ApiProfile } from './types'

export interface ChatOptions { signal?: AbortSignal; onText?: (full: string) => void }

function kindOf(status: number): AiError['kind'] {
  if (status === 401 || status === 403) return 'auth'
  return status === 429 ? 'rate' : 'http'
}

async function post(p: ApiProfile, messages: AiMessage[], signal?: AbortSignal): Promise<Response> {
  const path = p.provider === 'claude' ? '/messages' : '/chat/completions'
  let res: Response
  try {
    res = await fetch(endpointBase(p.endpoint) + path, { method: 'POST', headers: apiHeaders(p), body: JSON.stringify(requestBody(p, messages)), signal })
  } catch (err) {
    if (signal?.aborted) throw err
    throw new AiError('network', String(err))
  }
  if (res.ok) return res
  const detail = errorText(await res.text().catch(() => ''))
  // 不看圖的模型會直接拒絕，改成只送文字再試一次。
  if (res.status === 400 && messages.some((m) => m.images?.length)) return post(p, messages.map(({ images: _, ...m }) => m), signal)
  throw new AiError(kindOf(res.status), detail, res.status)
}

async function readStream(res: Response, onText?: (full: string) => void): Promise<{ text: string; stop?: string }> {
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let text = ''
  let stop: string | undefined
  const take = (line: string): void => {
    if (!line.startsWith('data:')) return
    const raw = line.slice(5).trim()
    if (!raw || raw === '[DONE]') return
    const chunk = readChunk(raw)
    if (chunk.error) throw new AiError('http', chunk.error)
    stop = chunk.stop ?? stop
    if (!chunk.text) return
    text += chunk.text
    onText?.(text)
  }
  for (;;) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const lines = buffer.split(/\r?\n/)
    buffer = done ? '' : lines.pop()!
    lines.forEach(take)
    if (done) return { text, stop }
  }
}

async function send(p: ApiProfile, messages: AiMessage[], { signal, onText }: ChatOptions): Promise<string> {
  const res = await post(p, messages, signal)
  // 有些中轉站會忽略 stream，照回傳的格式決定怎麼讀。
  const streaming = (res.headers.get('content-type') ?? '').includes('event-stream')
  let out: { text: string; stop?: string }
  try {
    out = streaming && res.body ? await readStream(res, onText) : readWhole(await res.json())
  } catch (err) {
    if (signal?.aborted || err instanceof AiError) throw err
    throw new AiError('network', String(err))
  }
  if (out.stop === 'refusal' || out.stop === 'content_filter') throw new AiError('refusal')
  if (!out.text.trim()) throw new AiError(out.stop === 'max_tokens' || out.stop === 'length' ? 'length' : 'empty')
  return out.text
}

export async function chat(p: ApiProfile, messages: AiMessage[], options: ChatOptions = {}): Promise<string> {
  try {
    const text = await send(p, withLanguage(messages), options)
    noteOk()
    return text
  } catch (err) {
    noteFailure(err, p)
    throw err
  }
}
