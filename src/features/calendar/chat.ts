// 日曆讓他知道的事。只說你自己記過的，範例裡預設的心情不算。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { CalendarRepo } from './data/repo'
import { dateKey } from './logic/monthCells'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
const today = (): string => {
  const d = new Date()
  return dateKey(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

export const chat: ChatExtension = {
  knows: [
    {
      id: 'mood', label: 'calendar.links.mood', short: 'calendar.links.moodShort', icon: 'heart', defaultOn: true,
      build: async () => {
        const { mood } = await (await repo()).marked(today())
        return mood ? t('links.moodText', { mood: t(`moods.${mood}`) }) : ''
      },
    },
    {
      id: 'tasks', label: 'calendar.links.tasks', short: 'calendar.links.tasksShort', icon: 'checklist', defaultOn: false,
      build: async () => {
        const { tasks } = await (await repo()).getDayPlan('me', today())
        return tasks.length ? t('links.tasksText', { list: tasks.map((x) => (x.done ? t('links.done', { name: x.name }) : x.name)).join('、') }) : ''
      },
    },
    { id: 'period', label: 'calendar.links.period', short: 'calendar.links.periodShort', icon: 'drop', defaultOn: false, build: async () => ((await (await repo()).marked(today())).period ? t('links.periodText') : '') },
  ],
}
