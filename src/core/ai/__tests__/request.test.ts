import { afterEach, describe, expect, it, vi } from 'vitest'
import { chat } from '../chat'
import { claudeMessages, readChunk, requestBody } from '../request'
import { DEFAULT_PARAMS, type AiMessage, type ApiProfile } from '../types'

const profile = (over: Partial<ApiProfile> = {}): ApiProfile => ({ id: 'p', name: '', provider: 'openai', endpoint: 'https://x.test/v1', apiKey: 'k', model: 'm', params: { ...DEFAULT_PARAMS }, ...over })
const talk: AiMessage[] = [
  { role: 'system', content: 'a' }, { role: 'system', content: 'b' }, { role: 'assistant', content: 'hi' },
  { role: 'user', content: 'yo' }, { role: 'system', content: 'note' },
]

describe('請求內容', () => {
  it('Claude：開頭的系統內容合併，頭尾都是使用者，同一方的連在一起', () => {
    const { system, messages } = claudeMessages(talk)
    expect(system).toBe('a\n\nb')
    expect(messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user'])
    expect(messages.at(-1)!.content).toHaveLength(2)
  })
  it('新的 Claude 不送溫度，舊的只送其中一個', () => {
    const body = (model: string) => requestBody(profile({ provider: 'claude', model, params: { ...DEFAULT_PARAMS, useTopP: true } }), talk)
    expect(body('claude-opus-4-8')).not.toHaveProperty('temperature')
    expect(body('claude-sonnet-4-5')).toMatchObject({ temperature: 1 })
    expect(body('claude-sonnet-4-5')).not.toHaveProperty('top_p')
  })
  it('兩種串流格式都認得', () => {
    expect(readChunk('{"choices":[{"delta":{"content":"嗨"}}]}').text).toBe('嗨')
    expect(readChunk('{"type":"content_block_delta","delta":{"type":"text_delta","text":"嗨"}}').text).toBe('嗨')
    expect(readChunk('{"type":"message_delta","delta":{"stop_reason":"refusal"}}').stop).toBe('refusal')
    expect(readChunk('oops')).toEqual({})
  })
})

describe('送出', () => {
  afterEach(() => { vi.unstubAllGlobals() })
  const reply = (body: string, status = 200, type = 'application/json') => new Response(body, { status, headers: { 'content-type': type } })

  it('不看圖的模型拒絕後，去掉圖片再試一次', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(reply('no', 400)).mockResolvedValueOnce(reply('{"choices":[{"message":{"content":"好"}}]}'))
    vi.stubGlobal('fetch', fetch)
    await expect(chat(profile(), [{ role: 'user', content: '看', images: ['data:image/png;base64,AA=='] }])).resolves.toBe('好')
    expect(fetch.mock.calls[1][1].body).not.toContain('image_url')
  })
  it('錯誤分成幾種', async () => {
    const kind = async (res: Response) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res))
      return chat(profile(), [{ role: 'user', content: 'x' }]).then(() => '', (e) => e.kind)
    }
    expect(await kind(reply('', 401))).toBe('auth')
    expect(await kind(reply('', 429))).toBe('rate')
    expect(await kind(reply('{"choices":[{"message":{"content":""},"finish_reason":"length"}]}'))).toBe('length')
    expect(await kind(reply('data: {"type":"message_delta","delta":{"stop_reason":"refusal"}}\n\n', 200, 'text/event-stream'))).toBe('refusal')
  })
  it('串流邊收邊給', async () => {
    const seen: string[] = []
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('data: {"choices":[{"delta":{"content":"你"}}]}\n\ndata: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n\n', 200, 'text/event-stream')))
    await expect(chat(profile(), [{ role: 'user', content: 'x' }], { onText: (s) => seen.push(s) })).resolves.toBe('你好')
    expect(seen).toEqual(['你', '你好'])
  })
})
