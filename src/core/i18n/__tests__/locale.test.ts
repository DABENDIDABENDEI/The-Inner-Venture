// 語言用到才下載：換得過去、下載失敗留在原本的、失敗的下次再試；接句子的標點跟著語言換。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { aside, currentLocale, everyWay, i18n, joined, labeled, loadLocale, offerMessages, quoted, registerMessages, setLocale } from '../index'

const t = (key: string): string => i18n.global.t(key)
afterEach(() => setLocale('zh-CN'))

describe('換語言', () => {
  it('先下載再換；下載不到就留在原本的，下次只補沒拿到的', async () => {
    registerMessages('zh-CN', { hi: '你好', only: '只有中文' }, 'demo')
    const good = vi.fn(async () => ({ default: { hi: 'Hello' } }))
    const weak = vi.fn(async () => ({ default: { hi: 'Hi' } })).mockRejectedValueOnce(new Error('offline'))
    offerMessages('en', good, 'demo')
    offerMessages('en', weak, 'late')
    await expect(setLocale('en')).rejects.toThrow('offline')
    expect(currentLocale()).toBe('zh-CN')
    await setLocale('en')
    expect([t('demo.hi'), t('late.hi'), t('common.save')]).toEqual(['Hello', 'Hi', 'Save'])
    expect(t('demo.only'), '沒翻的用簡體').toBe('只有中文')
    expect([good.mock.calls.length, weak.mock.calls.length]).toEqual([1, 2])
    expect(document.documentElement.lang).toBe('en')
  })
  it('認得每種語言的說法', async () => {
    await Promise.all([loadLocale('zh-TW'), loadLocale('en')])
    expect(everyWay('common.save')).toEqual(['保存', '儲存', 'Save'])
  })
})

it('標點跟著語言', async () => {
  const all = (): string[] => [joined(['a', '', 'b']), joined(['a', 'b'], 'comma'), joined(['a', 'b'], 'semi'), labeled('a', 'b'), quoted('a'), `a${aside('b')}`, aside('')]
  expect(all()).toEqual(['a、b', 'a，b', 'a；b', 'a：b', '「a」', 'a（b）', ''])
  await setLocale('en')
  expect(all()).toEqual(['a, b', 'a, b', 'a; b', 'a: b', '“a”', 'a (b)', ''])
})
