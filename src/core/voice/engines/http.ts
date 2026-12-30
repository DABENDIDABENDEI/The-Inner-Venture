import { VoiceError } from '../types'

/** 送出去；連不上和被拒絕分開說。 */
export async function post(url: string, apiKey: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const form = body instanceof FormData
  let res: Response
  try {
    res = await fetch(url, { method: 'POST', signal, headers: { Authorization: `Bearer ${apiKey}`, ...(form ? {} : { 'Content-Type': 'application/json' }) }, body: form ? body : JSON.stringify(body) })
  } catch (err) {
    if (signal?.aborted) throw err
    throw new VoiceError('network', err)
  }
  if (res.ok) return res
  throw new VoiceError(res.status === 401 || res.status === 403 ? 'key' : res.status === 429 || res.status === 402 ? 'limit' : 'data', `HTTP ${res.status}`)
}
export const base = (endpoint: string): string => endpoint.trim().replace(/\/+$/, '')
