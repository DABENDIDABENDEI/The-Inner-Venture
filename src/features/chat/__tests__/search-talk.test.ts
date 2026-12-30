import { expect, it } from 'vitest'
import { searchTalk } from '../logic/searchTalk'
import type { ChatMessage } from '../types'

const talk = (...texts: string[]): ChatMessage[] => texts.map((text, i) => ({ id: String(i), from: i % 2 ? 'them' : 'me', text, at: i }))
const texts = (parts: ChatMessage[][]): string[][] => parts.map((p) => p.map((m) => m.text))

it('連同前後兩句一起給，靠得近的不重複', () => {
  const rows = talk('a', 'b', '想去海边', '好啊', 'c', 'd', 'e', 'f', 'g', 'h')
  expect(texts(searchTalk(rows, '海边 好啊'))).toEqual([['b', '想去海边', '好啊', 'c', 'd']])
})
it('對到比較多詞的在前面；正在說的這幾句不找', () => {
  const rows = talk('海', '-', '-', '-', '-', '-', '海 冰淇淋', '-', '-', '-', '-', '-', '海')
  expect(searchTalk(rows, '海 冰淇淋').map((p) => p.map((m) => m.id))).toEqual([['4', '5', '6', '7', '8'], ['0', '1', '2']])
  expect(searchTalk(rows, '不存在')).toEqual([])
  expect(searchTalk(rows, ' ')).toEqual([])
})
