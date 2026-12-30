// 角色下棋時說什麼。用角色自己的人設和你們最近的聊天，棋步不由 AI 決定。
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { speakAs } from '@/core/prompt'
import { splitBubbles } from '@/core/talk'
import { wording } from '@/core/wording'
import type { Match } from '../types'
import { endText, leadOf, momentOf } from './moments'

/** start 剛開局；moment 棋盤上有事；end 下完了；said 你對他說話。 */
export type Cue = 'start' | 'moment' | 'end' | 'said'
/** 每局自己開口最多幾次：開局、下完各一次，中間三次。 */
export const MID_LINES = 3
/** 兩次開口中間至少隔幾步。 */
const REST = 8
const RECENT = 8

export const userName = async (characterId: string): Promise<string> => callMe(await meFor({ characterId }))
/** 剛剛那一步要不要說話。由 API 走棋時，話和棋一起回來，不另外問。 */
export const worthIt = (m: Match, user: string): boolean => m.brain === 'local' && m.spoke < MID_LINES + 1 && m.moves.length - m.spokeAt >= REST && !!momentOf(m, user)

/** 這局說過的話，放在提示詞最前面。 */
export function recentTalk({ talk, name }: Pick<Match, 'talk' | 'name'>, user: string): string {
  const before = talk.slice(-RECENT).map((l) => `${l.from === 'me' ? user : name}：${l.text}`)
  return before.length ? `${wording('games.ai.recent')}\n${before.join('\n')}\n\n` : ''
}
export async function lines(match: Match, cue: Cue): Promise<string[]> {
  const user = await userName(match.characterId)
  const game = i18n.global.t(`games.list.${match.game}.name`)
  const said = match.talk.filter((l) => l.from === 'me').at(-1)?.text ?? ''
  const task = wording(`games.ai.${cue}`, { user, game, lead: leadOf(match, user), moment: momentOf(match, user), result: endText(match, user), text: said })
  return splitBubbles(await speakAs(match.characterId, recentTalk(match, user) + task), [match.name]).slice(0, 3)
}
