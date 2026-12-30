import { describe, expect, it, vi } from 'vitest'
import type { AiMessage } from '@/core/ai'
import { runAgent, readCalls, hideCalls, linksBeside, setPermission, type AgentJob, type AgentTool, type Round } from '..'

vi.mock('@/core/storage', () => { let n = 0; return { newId: () => `s${++n}`, readSetting: (_: string, d: unknown) => d, writeSetting: () => {}, collection: () => ({ list: async () => [] }) } })

const tool = (name: string, patch: Partial<AgentTool> = {}): AgentTool => ({
  name, app: 'demo', label: `demo.${name}`, icon: 'search', guide: `demo.${name}Guide`, kind: 'read', input: ['word?'], defaultPermission: 'allow', run: async () => ({ text: 'ok' }), ...patch,
})
const call = (name: string, input: unknown): string => `<call tool="${name}">${typeof input === 'string' ? input : JSON.stringify(input)}</call>`

/** 照順序回答；記下每次收到的來回和交代。 */
function job(answers: string[], tools: AgentTool[], patch: Partial<AgentJob> = {}) {
  const asked: { more: AiMessage[]; note: string }[] = []
  const seen: Round[][] = []
  const abort = new AbortController()
  const run = (): Promise<Round[]> => runAgent({
    user: '我', tools, limit: 6, signal: abort.signal, approve: async () => true, context: () => ({ ctx: { chatId: 'x', charName: '他', userName: '我' } }),
    ask: async (more, note, onText) => { asked.push({ more: [...more], note }); const text = answers[asked.length - 1] ?? '好了'; onText(text); return text },
    onChange: (rounds) => { seen.push(structuredClone(rounds)) }, ...patch,
  })
  return { run, asked, seen, abort }
}

describe('讀工具的寫法', () => {
  it('參數是 JSON，值一律變成文字；引號不標準也行，空的就是沒有參數', () => {
    expect(readCalls(`我看看\n${call('a', { word: '海', days: 3 })}`)).toEqual([{ tool: 'a', input: { word: '海', days: '3' }, at: 4 }])
    expect(readCalls('<call tool=“a”></call>')[0]).toMatchObject({ tool: 'a', input: {} })
    expect(readCalls(call('a', '```json\n{"word":"x"}\n```'))[0].input).toEqual({ word: 'x' })
    expect(readCalls(call('a', '找海'))[0].broken).toBe(true)
    expect(readCalls(call('a', '{}'))[0].broken).toBeUndefined()
  })
  it('寫法不會露出來，寫到一半的也藏著', () => {
    expect(hideCalls(`我看看\n${call('a', {})}\n等我`)).toBe('我看看\n\n等我')
    expect(hideCalls('我看看\n<call tool="a">{"wo')).toBe('我看看\n')
    for (const half of ['<', '<c', '<ca', '<call', '<call to']) expect(hideCalls(`我看看${half}`), half).toBe('我看看')
  })
})

describe('一步一步做', () => {
  it('把結果交回去再問，直到不用工具；過程中的狀態都會更新', async () => {
    const run = vi.fn(async (input: Record<string, string>) => ({ text: `找到 ${input.word}`, brief: '1 处' }))
    const j = job([`我找找\n${call('a', { word: '海' })}`, '你说过想去海边'], [tool('a', { run })])
    const rounds = await j.run()
    expect(rounds.map((r) => r.raw.trim())).toEqual(['我找找', '你说过想去海边'])
    expect(rounds[0].steps).toMatchObject([{ tool: 'a', state: 'done', ask: '海', brief: '1 处', text: '找到 海' }])
    expect(j.asked[1].more.map((m) => m.role)).toEqual(['assistant', 'user'])
    expect(j.asked[1].more[1].content).toContain('a：找到 海')
    expect(j.asked[0].note).toContain('- a {"word"?}')
    expect(new Set(j.seen.flatMap((r) => r[0].steps.map((s) => s.state)))).toEqual(new Set(['running', 'done']))
  })
  it('不用工具就只問一次', async () => {
    const j = job(['在'], [tool('a')])
    await j.run()
    expect(j.asked).toHaveLength(1)
  })
  it('最後一次不能再用工具，請他直接說結果', async () => {
    const run = vi.fn(async () => 'x')
    const j = job(Array.from({ length: 9 }, (_, i) => call('a', { word: String(i) })), [tool('a', { run })], { limit: 3 })
    const rounds = await j.run()
    expect(j.asked).toHaveLength(3)
    expect(run).toHaveBeenCalledTimes(2)
    expect(j.asked[2].note).not.toContain('- a')
    expect(rounds[2].steps).toEqual([])
  })
  it('一樣的事不做第二次：查看的給上次的結果，修改的說做過了', async () => {
    const [read, write] = [vi.fn(async () => '内容'), vi.fn(async () => '改好了')]
    const both = call('r', { word: '1' }) + call('w', { word: '1' })
    const j = job([both, both], [tool('r', { run: read }), tool('w', { run: write, kind: 'write' })])
    await j.run()
    expect(read).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledTimes(1)
    const again = j.asked[2].more.at(-1)!.content
    expect(again).toContain('r：内容')
    expect(again).not.toContain('w：改好了')
  })
  it('沒有這個工具、參數看不懂、少寫、出錯都告訴模型，不會中斷', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bad = tool('bad', { run: async () => { throw new Error('连不上') } })
    const j = job([call('none', {}) + call('a', '乱写') + call('need', {}) + call('bad', {})], [tool('a'), tool('need', { input: ['must'] }), bad])
    const [first] = await j.run()
    expect(first.steps.map((s) => s.state)).toEqual(['failed', 'failed', 'failed', 'failed'])
    expect(j.asked[1].more[1].content).toMatch(/none：.*a、need、bad[\s\S]*JSON[\s\S]*must[\s\S]*连不上/)
  })
  it('先詢問的等你決定；不同意就不做，也不再問同一件', async () => {
    const run = vi.fn(async () => '写好了')
    const ask = tool('w', { run, kind: 'write', defaultPermission: 'ask' })
    const no = job([call('w', { word: '1' })], [ask], { approve: async () => false })
    expect((await no.run())[0].steps[0].state).toBe('denied')
    expect(run).not.toHaveBeenCalled()
    expect(no.seen.some((r) => r[0].steps[0]?.state === 'waiting')).toBe(true)
    setPermission('w', 'allow')
    const approve = vi.fn(async () => false)
    await job([call('w', { word: '1' })], [ask], { approve }).run()
    expect(approve).not.toHaveBeenCalled()
    expect(run).toHaveBeenCalledTimes(1)
  })
  it('按停止時馬上停，不再問下一次', async () => {
    const j = job([call('a', {})], [tool('a', { run: () => new Promise(() => {}) })])
    const going = j.run()
    setTimeout(() => j.abort.abort(), 5)
    await expect(going).rejects.toThrow('aborted')
    expect(j.asked).toHaveLength(1)
  })
  it('最近做過的寫在說明裡', async () => {
    const j = job(['好'], [tool('a')], { did: ['昨天 新建收藏夹：睡前'] })
    await j.run()
    expect(j.asked[0].note).toContain('- 昨天 新建收藏夹：睡前')
  })
})

it('工具代替的動作在這段對話裡先關掉，其他開關照舊', () => {
  expect(linksBeside([tool('a', { app: 'calendar', instead: 'date' }), tool('b')], { 'space/post': false })).toEqual({ 'space/post': false, 'calendar/date': false })
})
