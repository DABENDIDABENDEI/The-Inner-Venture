// 對手的下一步從哪裡來：內建電腦，或你接的 API。API 沒回覆或選了不能走的，這一步就由內建電腦走。
import { aiReady } from '@/core/ai'
import { i18n } from '@/core/i18n'
import { askOnce, speakAs } from '@/core/prompt'
import { splitBubbles } from '@/core/talk'
import { wording } from '@/core/wording'
import type { Match } from '../types'
import { picksFor, readPick, sheetFor } from './ask'
import type { Move } from './boards'
import { leadOf } from './moments'
import { think } from './think'
import { recentTalk, userName } from './voice'

/** API 最多等多久。 */
const PATIENCE = 90_000
export interface Decision { move?: Move; lines: string[]; trouble?: 'failed' | 'invalid' }

const inTime = <T>(work: Promise<T>): Promise<T> => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('timeout')), PATIENCE)
  work.then(resolve, reject).finally(() => clearTimeout(timer))
})

async function askMove(m: Match): Promise<Decision> {
  const user = await userName(m.characterId)
  const picks = picksFor(m)
  const task = wording('games.ai.move', {
    user, game: i18n.global.t(`games.list.${m.game}.name`), side: i18n.global.t(`games.ask.side.${m.game}.${m.mine > 0 ? 'two' : 'one'}`), lead: leadOf(m, user),
  })
  const sheet = sheetFor(m, picks, user)
  const answer = await inTime(m.characterId ? speakAs(m.characterId, `${recentTalk(m, user)}${task}\n\n${sheet}`) : askOnce(task, sheet))
  const { move, text } = readPick(answer, picks)
  return { move, lines: move && m.speak && m.characterId ? splitBubbles(text, [m.name]).slice(0, 2) : [], trouble: move ? undefined : 'invalid' }
}

export async function decide(m: Match): Promise<Decision> {
  let trouble: Decision['trouble']
  if (m.brain === 'api') {
    try {
      if (!aiReady.value) throw new Error('no api')
      const decision = await askMove(m)
      if (decision.move) return decision
      trouble = decision.trouble
    } catch (err) {
      console.warn('[games] move by api failed', err)
      trouble = 'failed'
    }
  }
  return { move: await think(m.game, m.moves, m.level), lines: [], trouble }
}
