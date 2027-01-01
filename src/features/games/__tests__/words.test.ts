import { describe, expect, it } from 'vitest'
import cn from '../locales/zh-CN.json'
import en from '../locales/en.json'
import tw from '../locales/zh-TW.json'
import { i18n } from '@/core/i18n'
import { allWords, hideAnswer, isAnswer, pickQuestion, pickWord, slotsOf, wordAt } from '../logic/words'
import { nextWord, resultText, scoreOf } from '../logic/round'
import { addPoint, pathOf, readDrawing } from '../logic/strokes'
import type { Round } from '../types'

i18n.global.setLocaleMessage('zh-CN', { games: cn } as never)
i18n.global.setLocaleMessage('zh-TW', { games: tw } as never)
i18n.global.setLocaleMessage('en', { games: en } as never)
const round = (more: Partial<Round> = {}): Round => ({ id: 'r', game: 'guess', characterId: 'c1', name: '他', host: 'them', source: 'local', talk: [], used: 0, shown: 0, strokes: [], redraws: 0, at: 0, ...more })

describe('題庫', () => {
  it('每題都有答案和兩個提示，提示裡沒有答案，每種語言對得起來', () => {
    expect(allWords()).toHaveLength(100)
    for (const locale of ['zh-CN', 'zh-TW', 'en'] as const) {
      i18n.global.locale.value = locale
      for (const key of allWords()) {
        const w = wordAt(key)!
        expect(w.hints, key).toHaveLength(2)
        for (const h of w.hints) expect(hideAnswer(h, w), `${key} 的提示說出了答案`).toBe(h)
      }
      expect(new Set(allWords().map((k) => wordAt(k)!.answer)).size).toBe(100)
    }
    i18n.global.locale.value = 'zh-CN'
    expect(wordAt('animal.99')).toBeUndefined()
    expect(wordAt('')).toBeUndefined()
  })
  it('繁體、簡體、別的說法和口語都算對', () => {
    const cat = wordAt('animal.0')!
    for (const x of ['猫', '貓', '猫咪', ' 貓！', '是猫吗？', '我猜是一只猫']) expect(isAnswer(x, cat), x).toBe(true)
    for (const x of ['熊猫', '猫头鹰', '', '？']) expect(isAnswer(x, cat), x).toBe(false)
  })
  it('英文：單複數、冠詞、大小寫都算對，別的字裡剛好有的不算', () => {
    const [cat, key, ice] = ['animal.0', 'thing.2', 'food.1'].map((k) => wordAt(k)!)
    for (const x of ['Cat', 'a cat', 'cats!', 'Is it a cat?', 'It’s a kitty']) expect(isAnswer(x, cat), x).toBe(true)
    for (const x of ['caterpillar', 'the', 'a']) expect(isAnswer(x, cat), x).toBe(false)
    expect(isAnswer('the keys', key)).toBe(true)
    expect(isAnswer('icecream', ice)).toBe(true)
    expect(hideAnswer('A Cat is in this category. Cats purr.', cat)).toBe('A ○○○ is in this category. ○○○○ purr.')
    i18n.global.locale.value = 'en'
    expect(slotsOf(wordAt('food.1')!, 2)).toEqual(['i', 'c', '', '', '', '', '', ''])
    i18n.global.locale.value = 'zh-CN'
  })
  it('換題先出沒出過的；全部出過了也不會連續兩次一樣', () => {
    const all = allWords()
    expect(pickWord(all.slice(1))).toBe(all[0])
    for (let i = 0; i < 40; i++) expect(pickWord(all)).not.toBe(all[0])
    expect(nextWord(all.slice(1).map((word) => round({ word })))).toBe(all[0])
    expect(pickQuestion([], () => 0)).toBe(cn.deck.split('\n')[0])
    expect(pickQuestion([cn.deck.split('\n')[0]], () => 0)).toBe(cn.deck.split('\n')[1])
  })
  it('說溜嘴時蓋掉答案；格子先給幾個字', () => {
    const w = wordAt('food.1')!
    expect(hideAnswer('就是冰淇淋啦，雪糕也行', w)).toBe('就是○○○啦，○○也行')
    expect(slotsOf(w, 1)).toEqual(['冰', '', ''])
  })
})

describe('戰績和結果', () => {
  it('照遊戲分開算', () => {
    const all = [round({ end: 'win' }), round({ end: 'lose' }), round(), round({ game: 'truth', used: 3, end: 'done' }), round({ game: 'truth', used: 2 })]
    expect(scoreOf(all, 'guess')).toMatchObject({ win: 1, lose: 1 })
    expect(scoreOf(all, 'truth')).toMatchObject({ answered: 5, done: 1 })
  })
  it('說得出是誰猜的', () => {
    expect(resultText(round({ end: 'win' }), '小雨')).toBe('小雨猜出了答案')
    expect(resultText(round({ end: 'lose' }), '小雨')).toBe('小雨没猜出答案')
    expect(resultText(round({ game: 'draw', host: 'me', end: 'win' }), '小雨')).toBe('你猜出了答案')
    // 二十問由你出題：對方猜中是你輸。
    expect(resultText(round({ game: 'twenty', host: 'me', end: 'lose' }), '小雨')).toBe('你猜出了答案')
    expect(resultText(round({ game: 'twenty', host: 'me', end: 'win' }), '小雨')).toBe('你没猜出答案')
  })
})

describe('筆畫', () => {
  it('讀得懂角色寫的圖，看不懂的行略過，座標不會跑出去', () => {
    const s = readDrawing('好的\nline red 10,20 30,40\ncircle 50,50 20\n亂寫\ncurve ink 0,0 50,120 100,0\ndot 5,5\nline')
    expect(s.map((x) => x.c)).toEqual([1, 0, 0, 0])
    expect(s[0].p).toEqual([10, 20, 30, 40])
    expect(s[1].p.slice(0, 2)).toEqual([70, 50])
    expect(Math.max(...s[2].p)).toBeLessThanOrEqual(100)
    expect(s[3].p).toEqual([5, 5])
    expect(pathOf(s[3])).toBe('M5 5h.01')
  })
  it('太多筆時只留前面的；太近的點不記', () => {
    expect(readDrawing('line 1,1 2,2\n'.repeat(90))).toHaveLength(60)
    const s = { c: 0, w: 1, p: [] as number[] }
    expect([addPoint(s, 10, 10), addPoint(s, 10.2, 10), addPoint(s, 12, 10)]).toEqual([true, false, true])
    expect(s.p).toEqual([10, 10, 12, 10])
  })
})
