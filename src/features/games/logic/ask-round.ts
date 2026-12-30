// 猜詞、你畫我猜、二十問、真心話：請角色出題、猜、畫、回答。答案對不對由程式判斷，角色只負責說。
import { i18n } from '@/core/i18n'
import { speakAs } from '@/core/prompt'
import { stageImage, newId } from '@/core/storage'
import { splitBubbles } from '@/core/talk'
import { wording } from '@/core/wording'
import type { Round } from '../types'
import { answerOf, LIMITS, resultText } from './round'
import { readDrawing, type Stroke } from './strokes'
import { recentTalk, userName } from './voice'
import { hideAnswer, wordAt } from './words'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.format.${key}`, args)
/** 他寫的標記和其他的話。 */
export function pull(text: string, ...tags: string[]): { tag?: string; inside: string; rest: string } {
  for (const tag of tags) {
    const hit = new RegExp(`<${tag}>([\\s\\S]*?)(?:</${tag}>|$)`, 'i').exec(text)
    if (hit) return { tag, inside: hit[1].trim(), rest: text.replace(hit[0], '').trim() }
  }
  return { inside: '', rest: text.trim() }
}
/** 沒照格式寫：當成沒回覆，讓使用者重試。 */
export class BadReply extends Error {}
/** 模型看不到圖。 */
export class NoEyes extends Error {}

const linesOf = (text: string, r: Round, max = 3): string[] => splitBubbles(text.replace(/<\/?\w+\s*\/?>/g, ''), [r.name]).slice(0, max)
async function ask(r: Round, user: string, parts: string[], imageIds?: string[]): Promise<string> {
  return speakAs(r.characterId, recentTalk(r, user) + parts.filter(Boolean).join('\n\n'), imageIds)
}

/** 猜詞：給一個提示。tried：剛剛猜錯的答案。 */
export async function giveClue(r: Round, tried = ''): Promise<string[]> {
  const user = await userName(r.characterId)
  const word = wordAt(r.word)!
  const text = await ask(r, user, [tried ? wording('games.ai.clueAgain', { user, word: word.answer, text: tried }) : wording('games.ai.clue', { user, word: word.answer })])
  const lines = linesOf(text, r).map((l) => hideAnswer(l, word))
  if (!lines.length) throw new BadReply('clue')
  return lines
}

/** 你畫我猜：看圖猜。tried：之前猜錯的。 */
export async function guessDrawing(r: Round, picture: Blob, tried: string[]): Promise<{ guess: string; lines: string[] }> {
  const user = await userName(r.characterId)
  const id = `drawing:${newId()}`
  const drop = stageImage(id, picture)
  try {
    const text = await ask(r, user, [wording('games.ai.look', { user }), tried.length ? t('tried', { list: tried.join('、') }) : '', t('look')], [id])
    if (/<blind\s*\/?>/i.test(text)) throw new NoEyes('blind')
    const { inside, rest } = pull(text, 'guess')
    if (!inside) throw new BadReply('guess')
    return { guess: inside.split('\n')[0].replace(/[。.!！?？]+$/u, ''), lines: linesOf(rest, r, 2) }
  } finally { drop() }
}

/** 你畫我猜：由他畫。已經畫過時是在原來的圖上再加幾筆。 */
export async function drawWord(r: Round): Promise<{ strokes: Stroke[]; lines: string[] }> {
  const user = await userName(r.characterId)
  const word = wordAt(r.word)!
  const more = r.strokes.length > 0
  const text = await ask(r, user, [wording(more ? 'games.ai.drawMore' : 'games.ai.draw', { user, word: word.answer }), t('draw')])
  const { inside, rest } = pull(text, 'draw')
  const strokes = readDrawing(inside)
  if (!strokes.length) throw new BadReply('draw')
  return { strokes, lines: linesOf(rest, r, 1).map((l) => hideAnswer(l, word)) }
}

/** 二十問：他想好了，回答你的問題。 */
export async function answerQuestion(r: Round, question: string): Promise<string[]> {
  const user = await userName(r.characterId)
  const word = wordAt(r.word)!
  const { inside, rest } = pull(await ask(r, user, [wording('games.ai.answer', { user, word: word.answer, text: question }), t('answer')]), 'answer')
  if (!inside) throw new BadReply('answer')
  return [inside, ...linesOf(rest, r, 1)].map((l) => hideAnswer(l, word))
}

/** 二十問：你想好了，他問下一題，或直接猜。log：問過的和你的回答。 */
export async function nextQuestion(r: Round, log: string[]): Promise<{ step: 'ask' | 'guess'; topic: string; lines: string[] }> {
  const user = await userName(r.characterId)
  const final = r.used + 1 >= LIMITS.questions
  const text = await speakAs(r.characterId, [
    log.length ? `${t('log')}\n${log.map((l, i) => `${i + 1}. ${l}`).join('\n')}` : '',
    wording('games.ai.question', { user, n: r.used + 1 }), t(final ? 'lastQuestion' : 'question'),
  ].filter(Boolean).join('\n\n'))
  const { tag, inside, rest } = pull(text, 'guess', 'ask')
  if (!inside) throw new BadReply('question')
  return { step: tag === 'guess' ? 'guess' : 'ask', topic: inside, lines: linesOf(rest, r, 1) }
}

/** 真心話：他回答。withAsk：順便問你下一題。 */
export async function tellTruth(r: Round, withAsk: boolean, asked: string[]): Promise<{ lines: string[]; next: string }> {
  const user = await userName(r.characterId)
  const text = await ask(r, user, [wording('games.ai.truth', { user, text: r.topic }), withAsk ? askFormat(user, asked) : t('plain')])
  const { inside, rest } = pull(text, 'ask')
  const lines = linesOf(rest, r, 6)
  if (!lines.length) throw new BadReply('truth')
  return { lines, next: inside }
}
const askFormat = (user: string, asked: string[]): string => [t('thenAsk', { user }), asked.length ? t('asked', { list: asked.join(' / ') }) : ''].filter(Boolean).join('\n')

/** 真心話：你回答了，他說說感想。 */
export async function hearTruth(r: Round, question: string, said: string): Promise<string[]> {
  const user = await userName(r.characterId)
  return linesOf(await ask(r, user, [wording('games.ai.hear', { user, question, text: said })]), r)
}
/** 真心話：由他想一題問你。 */
export async function thinkQuestion(r: Round, asked: string[]): Promise<string> {
  const user = await userName(r.characterId)
  const text = await ask(r, user, [wording('games.ai.truthAsk', { user }), asked.length ? t('asked', { list: asked.join(' / ') }) : '', t('onlyAsk')])
  const next = pull(text, 'ask').inside || linesOf(text, r, 1)[0]
  if (!next) throw new BadReply('ask')
  return next
}

/** 結束時說一兩句。 */
export async function sayBye(r: Round): Promise<string[]> {
  const user = await userName(r.characterId)
  const game = i18n.global.t(`games.list.${r.game}.name`)
  return linesOf(await ask(r, user, [wording('games.ai.over', { user, game, word: answerOf(r), result: resultText(r, user) })]), r, 2)
}
