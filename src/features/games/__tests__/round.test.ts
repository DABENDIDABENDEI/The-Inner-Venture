// 角色的回覆怎麼讀：標記、說溜嘴、沒照格式、看不到圖。
import { beforeEach, describe, expect, it, vi } from 'vitest'
import cn from '../locales/zh-CN.json'
import tw from '../locales/zh-TW.json'
import { i18n } from '@/core/i18n'
import { answerQuestion, BadReply, drawWord, giveClue, guessDrawing, NoEyes, nextQuestion, pull, tellTruth, thinkQuestion } from '../logic/ask-round'
import type { Round } from '../types'

const speakAs = vi.hoisted(() => vi.fn<(id: string, task: string, images?: string[]) => Promise<string>>())
vi.mock('@/core/prompt', () => ({ speakAs }))
vi.mock('@/core/identity', () => ({ meFor: () => Promise.resolve(undefined), callMe: () => '小雨' }))
i18n.global.setLocaleMessage('zh-CN', { games: cn } as never)
i18n.global.setLocaleMessage('zh-TW', { games: tw } as never)
const round = (more: Partial<Round> = {}): Round => ({ id: 'r', game: 'guess', characterId: 'c1', name: '阿深', host: 'them', source: 'api', word: 'animal.5', talk: [], used: 0, shown: 0, strokes: [], redraws: 0, at: 0, ...more })
const says = (text: string): void => { speakAs.mockResolvedValue(text) }
const asked = (): string => speakAs.mock.calls[0][1]
beforeEach(() => speakAs.mockReset())

it('標記少了結尾也讀得到', () => {
  expect(pull('<guess>猫</guess>\n像吧', 'guess')).toEqual({ tag: 'guess', inside: '猫', rest: '像吧' })
  expect(pull('<answer>是', 'answer').inside).toBe('是')
  expect(pull('没有标记', 'answer')).toEqual({ inside: '', rest: '没有标记' })
})

describe('猜詞', () => {
  it('提示裡說出答案時蓋掉；猜錯後的提示知道你猜了什麼', async () => {
    says('阿深：它走路摇摇摆摆\n就是企鹅啦')
    expect(await giveClue(round(), '鸭子')).toEqual(['它走路摇摇摆摆', '就是○○啦'])
    expect(asked()).toContain('小雨猜「鸭子」')
  })
  it('空的回覆當成沒回', async () => {
    says('<x/>')
    await expect(giveClue(round())).rejects.toBeInstanceOf(BadReply)
  })
})
describe('你畫我猜', () => {
  it('附上圖，猜過的會告訴他；看不到圖會說出來', async () => {
    says('<guess>猫头鹰。</guess>\n眼睛好大')
    expect(await guessDrawing(round({ game: 'draw' }), new Blob(['x']), ['鸡'])).toEqual({ guess: '猫头鹰', lines: ['眼睛好大'] })
    expect(speakAs.mock.calls[0][2]).toHaveLength(1)
    expect(asked()).toContain('都不对：鸡')
    says('<blind/>')
    await expect(guessDrawing(round({ game: 'draw' }), new Blob(['x']), [])).rejects.toBeInstanceOf(NoEyes)
  })
  it('他畫的圖和話分開，話裡沒有答案；沒有圖就是沒回', async () => {
    says('<draw>\ncircle ink 50,50 30\nline orange 45,50 55,50\n</draw>\n画的是企鹅哦')
    const out = await drawWord(round({ game: 'draw' }))
    expect(out.strokes).toHaveLength(2)
    expect(out.lines).toEqual(['画的是○○哦'])
    says('我不会画')
    await expect(drawWord(round({ game: 'draw' }))).rejects.toBeInstanceOf(BadReply)
  })
})
describe('二十問', () => {
  it('回答你的問題；最後一題只能猜', async () => {
    says('<answer>不一定</answer>\n看情况')
    expect(await answerQuestion(round({ game: 'twenty' }), '它会飞吗')).toEqual(['不一定', '看情况'])
    speakAs.mockReset()
    says('<guess>企鹅</guess>')
    expect(await nextQuestion(round({ game: 'twenty', host: 'me', used: 19 }), ['会飞吗 不是'])).toEqual({ step: 'guess', topic: '企鹅', lines: [] })
    expect(asked()).toContain('1. 会飞吗 不是')
    expect(asked()).toContain('这是最后一题')
  })
})
describe('真心話', () => {
  it('回答和下一題分開；不重複問過的', async () => {
    says('上周吧\n看电影的时候\n<ask>那你呢，最近哭过吗？</ask>')
    expect(await tellTruth(round({ game: 'truth', topic: '最近一次哭是什么时候？' }), true, ['旧题目'])).toEqual({ lines: ['上周吧', '看电影的时候'], next: '那你呢，最近哭过吗？' })
    expect(asked()).toContain('不要重复：旧题目')
  })
  it('想題目時沒寫標記，就拿第一句', async () => {
    says('你最怕什么？')
    expect(await thinkQuestion(round({ game: 'truth' }), [])).toBe('你最怕什么？')
  })
})
