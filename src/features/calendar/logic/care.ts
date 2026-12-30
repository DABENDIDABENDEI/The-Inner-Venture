// 你在日曆上記了難過、生氣、疲憊，或記了月經來了：常陪你的那位可能會來問一聲。要不要說照聊天的「主動消息」和「AI 可取得的資訊」。
import { emit } from '@/core/events'
import { i18n } from '@/core/i18n'
import { callMe, companionFor, listCharacters, meFor } from '@/core/identity'
import { wording } from '@/core/wording'
import type { Mood } from '../types'
import type { Reminder } from './remind'

const LOW: Mood[] = ['sad', 'angry', 'tired']
const userOf = async (characterId: string): Promise<string> => callMe(await meFor({ characterId }))

export async function careMood(mood?: Mood): Promise<void> {
  const him = mood && LOW.includes(mood) ? await companionFor('calendar') : undefined
  if (him) emit('companion:cue', { characterId: him.id, topic: 'calendar/mood', about: wording('calendar.ai.mood', { user: await userOf(him.id), mood: i18n.global.t(`calendar.moods.${mood}`) }) })
}
export async function carePeriod(): Promise<void> {
  const him = await companionFor('calendar')
  if (him) emit('companion:cue', { characterId: him.id, topic: 'calendar/period', about: wording('calendar.ai.period', { user: await userOf(him.id) }) })
}
/** 和角色約好的事到時間了：除了平常的提醒，由約你的那位來說。一次只有一位。 */
export async function careDate(due: Reminder[], textOf: (x: Reminder) => string): Promise<void> {
  const cards = await listCharacters()
  const found = due.flatMap((x) => { const him = x.by && cards.find((c) => c.name === x.by); return him ? [{ x, him }] : [] })[0]
  if (found) emit('companion:cue', { characterId: found.him.id, sure: true, topic: 'calendar/tasks', about: wording('calendar.ai.date', { user: await userOf(found.him.id), text: textOf(found.x) }) })
}
