// 英文介面請 AI 用英文回答；中文介面送出去的內容一個字都不變。
import { afterAll, expect, it } from 'vitest'
import { setLocale } from '@/core/i18n'
import { withLanguage } from '../language'

const talk = [{ role: 'user', content: 'hi' }, { role: 'system', content: '规则' }, { role: 'system', content: '最后' }]
afterAll(() => setLocale('zh-CN'))

it.each(['zh-CN', 'zh-TW'] as const)('%s 不加東西', async (locale) => {
  await setLocale(locale)
  expect(withLanguage(talk)).toBe(talk)
})
it('英文加在第一段系統內容後面；沒有就自己一段', async () => {
  await setLocale('en')
  const made = withLanguage(talk)
  expect(made.map((m) => m.role)).toEqual(['user', 'system', 'system'])
  expect(made[1].content).toMatch(/^规则\n\n.*English/s)
  expect(made[2]).toEqual(talk[2])
  expect(withLanguage([talk[0]])[0]).toMatchObject({ role: 'system' })
})
