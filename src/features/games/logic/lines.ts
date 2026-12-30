// 一局寫成一句話，給角色看：玩什麼、什麼時候、結果。
import { formatDateTime, i18n } from '@/core/i18n'
import { isBoard, isMyTurn } from './match'
import { endText } from './moments'
import { answerOf, resultText } from './round'
import type { GameId, Match, Round } from '../types'

/** 真心話帶上最後幾句，他才記得你們說過什麼。 */
const TRUTHS = 8
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
export const nameOf = (game: GameId): string => t(`list.${game}.name`)
export const isMatch = (x: Match | Round): x is Match => isBoard(x.game)
/** 你贏了沒有。平手和真心話沒有輸贏，是 undefined。 */
export function wonBy(x: Match | Round): boolean | undefined {
  if (isMatch(x)) return x.end?.winner ? x.end.winner === x.mine : undefined
  return x.end === 'win' ? true : x.end === 'lose' ? false : undefined
}

export function lineOf(x: Match | Round, user: string): string {
  const args = { game: nameOf(x.game), time: formatDateTime(new Date(x.at)), user }
  if (!isMatch(x) && x.game === 'truth') return [t('links.truth', args), ...x.talk.slice(-TRUTHS).map((l) => `  ${l.from === 'me' ? user : t('round.you')}：${l.text}`)].join('\n')
  if (!x.end) return t('links.open', args)
  if (isMatch(x)) return t('links.done', { ...args, result: endText(x, user) })
  return answerOf(x) ? t('links.word', { ...args, word: answerOf(x), result: resultText(x, user) }) : t('links.done', { ...args, result: resultText(x, user) })
}
/** 還沒結束的那局，現在輪到誰。 */
export const turnOf = (x: Match | Round): string => t(isMatch(x) ? (isMyTurn(x) ? 'yourTurn' : 'theirTurn') : 'round.live')
