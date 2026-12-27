import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activeProfile, backupId, backupReady, createProfile, duplicateProfile, endpointHost, fetchModelIds, geminiModelsUrl, maskKey,
  parseEndpointAndKey, parseModelList, profileFor, profiles, removeProfile, setActiveProfile, testConnection,
} from '@/core/ai'

afterEach(() => { vi.unstubAllGlobals(); profiles.splice(0) })

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) })
const fail = (status: number, text = '') => ({ ok: false, status, json: async () => ({}), text: async () => text })

describe('貼上和顯示', () => {
  it('從貼上的文字找出端點和密鑰', () => {
    expect(parseEndpointAndKey('端點：https://relay.example/v1\n密鑰：sk-abcdefghijklmnopqrstu')).toEqual({ endpoint: 'https://relay.example/v1', apiKey: 'sk-abcdefghijklmnopqrstu' })
    expect(parseEndpointAndKey('https://a.example/v1 sk-1234567890abcdefXYZ')).toEqual({ endpoint: 'https://a.example/v1', apiKey: 'sk-1234567890abcdefXYZ' })
    expect(parseEndpointAndKey('隨便一句話')).toEqual({})
  })
  it('網址只留主機，密鑰只露頭尾', () => {
    expect(endpointHost('https://api.openai.com/v1')).toBe('api.openai.com')
    expect(maskKey('sk-1234567890')).toBe('sk-1…7890')
  })
})

describe('模型清單', () => {
  it('認得 OpenAI、純陣列、Gemini 三種格式', () => {
    expect(parseModelList({ data: [{ id: 'a' }, { id: 'b' }, { id: 'a' }] })).toEqual(['a', 'b'])
    expect(parseModelList(['x', { id: 'y' }])).toEqual(['x', 'y'])
    expect(parseModelList({ models: [{ name: 'models/gemini-pro' }] })).toEqual(['gemini-pro'])
  })
  it('404 時改問 Gemini 原生清單', async () => {
    expect(geminiModelsUrl('https://g.example/v1beta/openai/')).toBe('https://g.example/v1beta/models?pageSize=1000')
    const fetch = vi.fn().mockResolvedValueOnce(fail(404)).mockResolvedValueOnce(ok({ models: [{ name: 'models/z' }, { name: 'models/a' }] }))
    vi.stubGlobal('fetch', fetch)
    expect(await fetchModelIds({ provider: 'custom', endpoint: 'https://g.example/v1', apiKey: 'k' })).toEqual(['a', 'z'])
    expect(fetch.mock.calls[0][0]).toBe('https://g.example/v1/models')
  })
})

describe('測試連線', () => {
  const base = { id: 'x', name: 'x', apiKey: 'k', model: 'm', params: {} as never }
  it('Claude 走 /messages，帶瀏覽器直連的標頭', async () => {
    const fetch = vi.fn().mockResolvedValue(ok({ content: [{ text: 'Hello!' }] }))
    vi.stubGlobal('fetch', fetch)
    expect(await testConnection({ ...base, provider: 'claude', endpoint: 'https://api.anthropic.com/v1/' })).toBe('Hello!')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    expect(init.headers['anthropic-dangerous-direct-browser-access']).toBe('true')
  })
  it('其他走 /chat/completions，錯誤帶上狀態碼', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ choices: [{ message: { content: ' hi ' } }] })))
    expect(await testConnection({ ...base, provider: 'openai', endpoint: 'https://o.example/v1' })).toBe('hi')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail(401, 'bad key')))
    await expect(testConnection({ ...base, provider: 'openai', endpoint: 'https://o.example/v1' })).rejects.toThrow('HTTP 401：bad key')
  })
})

describe('配置', () => {
  it('第一組自動變成目前用的；副本插在後面；刪掉目前用的就換回第一組', () => {
    const a = createProfile('A')
    const b = createProfile('B')
    expect(activeProfile.value?.id).toBe(a.id)
    setActiveProfile(b.id)
    const c = duplicateProfile(b.id, 'B 副本')
    expect(profiles.map((p) => p.name)).toEqual(['A', 'B', 'B 副本'])
    expect(c?.params).not.toBe(b.params)
    removeProfile(b.id)
    expect(activeProfile.value?.id).toBe(a.id)
  })
  it('備用的沒設定好就用主要的；刪掉那組時清空', () => {
    const [main, spare] = [createProfile('主'), createProfile('備')]
    setActiveProfile(main.id)
    backupId.value = spare.id
    expect(profileFor('backup')?.id).toBe(main.id)
    Object.assign(profiles.find((p) => p.id === spare.id)!, { endpoint: 'https://o.example/v1', apiKey: 'k', model: 'm' })
    expect(backupReady.value).toBe(true)
    expect(profileFor('backup')?.id).toBe(spare.id)
    expect(profileFor('main')?.id).toBe(main.id)
    removeProfile(spare.id)
    expect(backupId.value).toBe('')
  })
})
