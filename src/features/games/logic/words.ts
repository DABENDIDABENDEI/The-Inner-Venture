// 題庫：猜詞、你畫我猜、二十問共用。內容在語言檔 games.words，一行一題：答案/別的說法|提示|提示。
// 棋局裡只記題號（類別和第幾題），所以換語言也接得下去；要加新題只能加在最後面。
import { i18n, DEFAULT_LOCALE, LOCALES } from '@/core/i18n'

export const TOPICS = ['animal', 'food', 'thing', 'place', 'action'] as const
export type Topic = (typeof TOPICS)[number]
export interface Word { key: string; topic: Topic; answer: string; hints: string[]; /** 每種語言的每種說法 */ names: string[] }

type Bank = { words: Record<Topic, string>; deck: string }
/** 那種語言還沒下載時用簡體的。 */
const bankOf = (locale: string): Bank => {
  const read = (l: string): Bank | undefined => (i18n.global.getLocaleMessage(l) as unknown as { games?: Bank }).games
  return read(locale) ?? read(DEFAULT_LOCALE)!
}
const rows = (topic: Topic, locale: string): string[] => bankOf(locale).words[topic].split('\n')

/** 去掉空白和標點、全形轉半形、英文不分大小寫。 */
export const normalize = (s: string): string => s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')

export const allWords = (): string[] => TOPICS.flatMap((topic) => rows(topic, 'zh-CN').map((_, i) => `${topic}.${i}`))
export function wordAt(key = ''): Word | undefined {
  const [topic, no] = key.split('.') as [Topic, string]
  if (!TOPICS.includes(topic) || !rows(topic, 'zh-CN')[Number(no)]) return undefined
  const [names, ...hints] = rows(topic, i18n.global.locale.value)[Number(no)].split('|')
  return { key, topic, answer: names.split('/')[0], hints, names: LOCALES.flatMap((l) => rows(topic, l)[Number(no)].split('|')[0].split('/')) }
}
/** 換一題：先挑沒出過的，全部出過了就從頭，但不會和上一題一樣。 */
export function pickWord(used: string[], random = Math.random): string {
  const all = allWords()
  const fresh = all.filter((k) => !used.includes(k))
  const from = fresh.length ? fresh : all.filter((k) => k !== used[0])
  return from[Math.floor(random() * from.length)]
}

/** 英文的單數、複數當作一樣。 */
const same = (a: string, b: string): boolean => a === b || (/^[a-z]+$/.test(a + b) && ['s', 'es'].some((end) => a + end === b || b + end === a))
const said = (text: string): string => normalize(text.replace(/^\s*(?:(?:i guess|is it|it[’']?s|it is|the answer is)\b)?\s*(?:(?:an?|the)\s)?/i, '')).replace(/^(我猜|是不是|答案是|是|一只|一個|一个|一隻)+/u, '').replace(/[吗嗎吧呢]+$/u, '')
export const isAnswer = (text: string, word: Word): boolean => !!normalize(text) && word.names.some((n) => [normalize(text), said(text)].some((x) => same(x, normalize(n))))
/** 提示裡不小心說出答案時蓋掉。 */
export function hideAnswer(text: string, word: Word): string {
  const spots = (n: string): string => '○'.repeat([...n.replace(/\s/g, '')].length)
  // 英文要整個字才算，不然 category 裡的 cat 也會被蓋掉。
  return [...word.names].sort((a, b) => b.length - a.length).reduce((out, n) => (/^[a-z ]+$/.test(n) ? out.replace(new RegExp(`\\b${n}(?:e?s)?\\b`, 'gi'), spots) : n.length > 1 ? out.split(n).join(spots(n)) : out), text)
}
/** 答案的格子：先給幾個字看；空格不佔格子。 */
export const slotsOf = (word: Word, shown: number): string[] => [...word.answer.replace(/\s/g, '')].map((ch, i) => (i < shown ? ch : ''))

/** 真心話的題目，換一題時不重複剛剛問過的。 */
export function pickQuestion(asked: string[], random = Math.random): string {
  const deck = bankOf(i18n.global.locale.value).deck.split('\n')
  const fresh = deck.filter((q) => !asked.includes(q))
  const from = fresh.length ? fresh : deck
  return from[Math.floor(random() * from.length)]
}
