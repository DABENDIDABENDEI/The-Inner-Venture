// 猜詞、你畫我猜、二十問、真心話的一局：上限、開局、戰績、結果怎麼寫。
import { i18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import type { CharacterSummary } from '@/core/identity'
import type { Host, Round, RoundSetup, WordId } from '../types'
import { pickWord, wordAt } from './words'

export const WORD_IDS = ['guess', 'draw', 'twenty', 'truth'] as const
export const isWord = (id: unknown): id is WordId => (WORD_IDS as readonly unknown[]).includes(id)
/** 二十問問幾題；你畫我猜時對方可以猜幾次、可以請他加畫幾次；猜詞由 API 出提示時最多幾個。 */
export const LIMITS = { questions: 20, guesses: 5, redraws: 3, clues: 5 } as const

export interface RoundChoice { host: Host; source: Round['source'] }
const SETUP = 'games.rounds'
/** 猜詞永遠是對方出題。 */
export const lastChoice = (game: WordId): RoundChoice => ({ host: game === 'draw' ? 'me' : 'them', source: game === 'truth' ? 'api' : 'local', ...readSetting<Partial<Record<WordId, RoundChoice>>>(SETUP, {})[game] })
export const keepChoice = (game: WordId, choice: RoundChoice): void => writeSetting(SETUP, { ...readSetting(SETUP, {}), [game]: choice })

/** 照選好的（或上次的）設定開一局。角色不能出題時用內建題庫。 */
export const roundFor = (game: WordId, him: CharacterSummary | undefined, form: RoundChoice, canAsk: boolean, computer: string): RoundSetup =>
  ({ game, characterId: him?.id ?? '', name: him?.name ?? computer, host: game === 'guess' ? 'them' : form.host, source: canAsk ? form.source : 'local' })

/** 需要先定好答案的：猜詞、你畫我猜，和對方出題的二十問。 */
export const needsWord = ({ game, host }: Pick<Round, 'game' | 'host'>): boolean => game === 'guess' || game === 'draw' || (game === 'twenty' && host === 'them')
/** 換一題時，不出最近出過的。 */
export const nextWord = (rounds: Round[]): string => pickWord(rounds.flatMap((r) => r.word ?? []))

export interface Score { win: number; lose: number; done: number; answered: number }
export function scoreOf(rounds: Round[], game: WordId): Score {
  const out: Score = { win: 0, lose: 0, done: 0, answered: 0 }
  for (const r of rounds) if (r.game === game) {
    if (r.end) out[r.end] += 1
    if (game === 'truth') out.answered += r.used
  }
  return out
}

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
/** 猜的人是誰：二十問、你畫我猜由你出題時，猜的是對方。 */
const guesser = (r: Round): Host => (r.host === 'me' && r.game !== 'guess' ? 'them' : 'me')
/** 結果寫成一句話，給 AI 看。user：對他來說你是誰。 */
export function resultText(r: Round, user: string, them = i18n.global.t('games.round.you')): string {
  if (r.game === 'truth') return t('round.answered', { n: r.used })
  // 你畫我猜是一起贏；只有二十問由你出題時，對方猜中是你輸。
  const right = (r.end === 'win') !== (r.game === 'twenty' && r.host === 'me')
  return t(right ? 'round.guessed' : 'round.missed', { who: guesser(r) === 'me' ? user : them })
}
export const answerOf = (r: Round): string => wordAt(r.word)?.answer ?? r.answer ?? ''
