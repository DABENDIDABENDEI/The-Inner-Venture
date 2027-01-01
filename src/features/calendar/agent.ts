// Agent 模式的日曆工具：看某幾天、找一件事、更新計劃。經期不在這裡，那要另外開。
import { loadRepo, type ToolDef } from '@/core/feature'
import { currentLocale, i18n, joined } from '@/core/i18n'
import type { CalendarRepo } from './data/repo'
import { readDate, shortDate, todayKey, toKey, toNum } from './logic/dates'
import { editPlans } from './logic/edits'
import { festivalsOn } from './logic/festivals'
import { hoursOf } from './logic/hours'
import type { Task } from './types'

const MOST_DAYS = 31
const BACK = 60
const AHEAD = 400
const MOST = 12
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
const weekday = (key: string): string => new Intl.DateTimeFormat(currentLocale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(key))
const dayName = (key: string): string => `${key}（${weekday(key)}）`
function planName(k: Task): string {
  const name = [hoursOf(k), k.name].filter(Boolean).join(' ') + (k.repeat ? `（${t(`repeat.${k.repeat}`)}）` : '')
  return k.done ? t('links.done', { name }) : name
}

async function dayLine(key: string): Promise<{ text: string; count: number }> {
  const { tasks } = await (await repo()).getDayPlan('me', key)
  const parts = [...festivalsOn(toNum(key)).map((f) => t(`festivals.${f}`)), ...tasks.map(planName)]
  return { text: `${dayName(key)}：${parts.join('；') || t('agentTools.free')}`, count: tasks.length }
}

export const tools: ToolDef[] = [
  {
    name: 'calendar_look', label: 'calendar.agentTools.look', icon: 'calendar', guide: 'calendar.agentTools.lookGuide', kind: 'read', input: ['from?', 'days?'], about: 'tasks', defaultPermission: 'allow',
    run: async ({ from, days }) => {
      const start = readDate(from) ?? todayKey()
      const n = Math.min(MOST_DAYS, Math.max(1, Math.round(Number(days)) || 7))
      const rows = await Promise.all(Array.from({ length: n }, (_, i) => dayLine(toKey(toNum(start) + i))))
      const count = rows.reduce((sum, r) => sum + r.count, 0)
      const range = n > 1 ? `${shortDate(start)}–${shortDate(toKey(toNum(start) + n - 1))}` : shortDate(start)
      return { text: rows.map((r) => r.text).join('\n'), brief: t('agentTools.lookBrief', { range, n: count }) }
    },
  },
  {
    name: 'calendar_find', label: 'calendar.agentTools.find', icon: 'search', guide: 'calendar.agentTools.findGuide', kind: 'read', input: ['word'], about: 'tasks', defaultPermission: 'allow',
    run: async ({ word }) => {
      const rows = (await (await repo()).upcoming(toKey(toNum(todayKey()) - BACK), BACK + AHEAD)).filter((k) => `${k.name}${k.note ?? ''}`.includes(word)).slice(0, MOST)
      return { text: rows.map((k) => `${dayName(k.date)} ${planName(k)}`).join('\n'), brief: t('agentTools.findBrief', { word, n: rows.length }) }
    },
  },
  {
    name: 'calendar_edit', label: 'calendar.links.planShort', icon: 'edit', guide: 'calendar.agentTools.editGuide', kind: 'write', input: ['edits'], about: 'tasks', instead: 'date', defaultPermission: 'allow',
    run: async ({ edits }, { charName }) => {
      const did = joined(await editPlans(await repo(), edits, charName))
      return did ? { text: did, brief: did } : t('agentTools.same')
    },
  },
]
