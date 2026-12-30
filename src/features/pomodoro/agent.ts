// Agent 模式的番茄鐘工具：看你這幾天專注了多久、做了什麼。
import { loadRepo, type ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { PomodoroRepo } from './data/repo'
import { byDay } from './logic/records'

const DAY = 86_400_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`pomodoro.agentTools.${key}`, args)

export const tools: ToolDef[] = [{
  name: 'focus_look', label: 'pomodoro.agentTools.look', icon: 'timer', guide: 'pomodoro.agentTools.lookGuide', kind: 'read', input: ['days?'], defaultPermission: 'allow',
  run: async ({ days }) => {
    const n = Math.min(60, Math.max(1, Math.round(Number(days)) || 7))
    const rows = (await (await loadRepo<PomodoroRepo>('pomodoro')).listRecords()).filter((r) => r.at > Date.now() - n * DAY)
    const text = byDay(rows).map((g) => `${g.day}：${t('minutes', { n: g.minutes })}（${[...new Set(g.rows.map((r) => r.task).filter(Boolean))].join('、')}）`)
    return { text: text.join('\n'), brief: t('brief', { days: n, n: rows.reduce((sum, r) => sum + r.minutes, 0) }) }
  },
}]
