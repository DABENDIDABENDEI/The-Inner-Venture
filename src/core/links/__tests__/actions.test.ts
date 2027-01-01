// 角色能做的事：現在的狀態和最近做過的都告訴他，沒改到的不算做了，短信裡只給能做的。
import { beforeEach, expect, it, vi } from 'vitest'
import type { ChatAction, FeatureManifest } from '@/core/feature'

const app = vi.hoisted(() => ({ features: [] as unknown[] }))
vi.mock('@/core/feature', () => ({ installed: { get value() { return app.features } }, isUsable: () => true }))
vi.mock('@/core/i18n', () => ({ i18n: { global: { t: (key: string) => key } }, everyWay: (key: string) => [key], labeled: (a: string, b: string) => `${a}：${b}` }))
vi.mock('@/core/wording', () => ({ wording: (key: string) => key }))
const { abilityText, cardOf, cardTag, plusSheets, runActions } = await import('../index')

const ctx = { chatId: 'a', characterId: 'c', charName: '他', userName: '我' }
const action = (tag: string, more: Partial<ChatAction>): ChatAction => ({ tag, label: tag.toUpperCase(), short: tag, icon: '', guide: `guide-${tag}`, defaultOn: true, run: async () => {}, ...more })
const install = (...actions: ChatAction[]): void => { app.features = [{ id: 'x', name: 'x', icon: '', chat: { actions, knows: [{ id: 'info', label: '', short: '', icon: '', defaultOn: true, build: async () => '' }] } } satisfies FeatureManifest] }
beforeEach(() => install(
  action('date', { anywhere: true, about: 'info', state: async () => 'saved: movie', run: async (text) => (text === 'movie' ? false : text) }),
  action('post', {}), action('bad', { anywhere: true, state: async () => { throw new Error('no') } }),
))

it('說明下面寫現在的狀態，最後寫最近做過的（關掉的不提）；讀不到狀態不影響', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const text = await abilityText(ctx, {}, 'all', [{ time: '12/30', did: ['DATE：dinner', 'OFF：secret'] }, { time: '12/31', did: ['OFF：secret'] }])
  expect(text).toBe('prompt.abilities\n<date>…</date> guide-date\nsaved: movie\n<post>…</post> guide-post\n<bad>…</bad> guide-bad\n\nprompt.did\n- 12/30 DATE：dinner')
})
it('Agent 模式用工具做過的同一件事，平常也記得', async () => {
  const [feature] = app.features as FeatureManifest[]
  feature.tools = [{ name: 'x_date', label: 'EDIT', icon: '', guide: '', kind: 'write', input: [], instead: 'date', defaultPermission: 'allow', run: async () => '' }]
  expect(await abilityText(ctx, {}, 'all', [{ time: '1/1', did: ['EDIT：party', 'LOOK：3'] }])).toContain('- 1/1 EDIT：party')
  expect(await abilityText(ctx, {}, 'all', [{ time: '1/1', did: ['LOOK：3'] }])).not.toContain('prompt.did')
})
it('已經是那樣的不算做了；有說改了什麼就寫出來', async () => {
  const found = [{ tag: 'date', text: 'movie' }, { tag: 'date', text: 'dinner' }, { tag: 'post', text: 'hi' }]
  expect(await runActions(found, ctx)).toEqual(['DATE：dinner', 'POST'])
})
it('不讓他知道的，不說現在的狀態，也不提做過；還是能改', async () => {
  const text = await abilityText(ctx, { 'x/info': false, 'x/post': false, 'x/bad': false }, 'all', [{ time: '12/30', did: ['DATE：dinner'] }])
  expect(text).toBe('prompt.abilities\n<date>…</date> guide-date')
  expect(await runActions([{ tag: 'date', text: 'dinner' }], ctx, { 'x/info': false })).toEqual(['DATE：dinner'])
})
it('短信只能做 anywhere 的，其他地方只說話；關掉的不給', async () => {
  expect(await abilityText(ctx, { 'x/bad': false }, 'anywhere')).toBe('prompt.abilities\n<date>…</date> guide-date\nsaved: movie')
  expect(await runActions([{ tag: 'post', text: 'hi' }], ctx, {}, 'anywhere')).toEqual([])
  expect(await abilityText(ctx, {}, 'none')).toBe('')
})
it('現在沒有東西要做的（ready）整條不提；讀不到也當作沒有', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  install(action('take', { ready: async () => false }), action('post', { ready: async () => true }), action('bad', { ready: async () => { throw new Error('no') } }))
  expect(await abilityText(ctx)).toBe('prompt.abilities\n<post>…</post> guide-post')
})
it('功能自己的卡片和抽屜：照編號找得到，寫成一行時前面有種類', () => {
  const component = async () => ({})
  app.features = [{ id: 'purse', name: 'x', icon: '', chat: { sheets: [{ id: 'send', label: 'l', icon: 'packet', component }], cards: [{ id: 'deal', component }] } }]
  expect(plusSheets().map((x) => x.key)).toEqual(['purse/send'])
  expect(cardOf('purse/deal')?.component).toBe(component)
  expect(cardOf('purse/none')).toBeUndefined()
  expect(cardTag({ title: '紅包', note: '早安\n第二行', text: '', view: { key: 'purse/deal', ref: '1' } })).toBe('[紅包] 早安')
  expect(cardTag({ title: '歌', text: '' })).toBe('')
})
