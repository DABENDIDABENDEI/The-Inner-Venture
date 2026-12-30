import { afterEach, describe, expect, it, vi } from 'vitest'
import { aiLog, chat, DEFAULT_PARAMS, freshFailures, type ApiProfile } from '..'

const p: ApiProfile = { id: 'p', name: 'p', provider: 'custom', endpoint: 'https://x/v1', apiKey: 'sk-secret-12345678', model: 'm', params: { ...DEFAULT_PARAMS } }
const reply = (status: number, body: unknown) => vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))
const say = () => chat(p, [{ role: 'user', content: '秘密的話' }])
afterEach(() => { vi.unstubAllGlobals(); aiLog.failures = []; aiLog.okAt = undefined })

describe('最近的 AI 請求', () => {
  it('失敗記原因，不記密鑰和聊天內容；成功以後就不算', async () => {
    reply(401, { error: { message: 'bad key sk-secret-12345678' } })
    await expect(say()).rejects.toThrow()
    expect(freshFailures()).toMatchObject([{ kind: 'auth', status: 401 }])
    expect(JSON.stringify(aiLog)).not.toMatch(/secret|秘密/)
    await new Promise((done) => setTimeout(done, 5))
    reply(200, { choices: [{ message: { content: '好' } }] })
    expect(await say()).toBe('好')
    expect(freshFailures()).toEqual([])
    expect(aiLog.failures).toHaveLength(1)
  })
  it('自己按停止不算失敗', async () => {
    const stop = new AbortController()
    vi.stubGlobal('fetch', async () => { stop.abort(); throw new DOMException('stop', 'AbortError') })
    await expect(chat(p, [], { signal: stop.signal })).rejects.toThrow()
    expect(aiLog.failures).toEqual([])
  })
})
