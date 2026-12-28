// 日曆讓角色知道的事。經期預設不給，由使用者自己打開。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { CalendarRepo } from './data/repo'
import { todayKey } from './logic/dates'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
/** 快到了才說：預測日前幾天。 */
const SOON = 3

async function periodText(): Promise<string> {
  const { status } = await (await repo()).cycle()
  if (status.kind === 'on') return t('links.periodText', { n: status.day })
  if (status.kind === 'late') return t('links.periodLate', { n: status.days })
  if (status.kind !== 'next' || status.left > SOON) return ''
  return status.left ? t('links.periodSoon', { n: status.left }) : t('links.periodToday')
}

export const chat: ChatExtension = {
  knows: [
    {
      id: 'mood', label: 'calendar.links.mood', short: 'calendar.links.moodShort', icon: 'heart', defaultOn: true,
      build: async () => {
        const { mood } = await (await repo()).getDayPlan('me', todayKey())
        return mood ? t('links.moodText', { mood: t(`moods.${mood}`) }) : ''
      },
    },
    {
      id: 'tasks', label: 'calendar.links.tasks', short: 'calendar.links.tasksShort', icon: 'checklist', defaultOn: false,
      build: async () => {
        const { tasks } = await (await repo()).getDayPlan('me', todayKey())
        const line = tasks.map((x) => {
          const name = x.time ? `${x.time} ${x.name}` : x.name
          return x.done ? t('links.done', { name }) : name
        })
        return line.length ? t('links.tasksText', { list: line.join('、') }) : ''
      },
    },
    { id: 'period', label: 'calendar.links.period', short: 'calendar.links.periodShort', icon: 'drop', defaultOn: false, build: periodText },
  ],
}
