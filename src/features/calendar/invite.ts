// 「約定」：他約你某天做一件事，你接受了才記到日曆，到時間由他來提醒。
import { loadRepo, type ChatLinkContext, type InviteDef, type NowItem } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import type { CalendarRepo } from './data/repo'
import { shortDate, todayKey } from './logic/dates'
import { addPlan } from './logic/edits'
import { hoursOf } from './logic/hours'
import { already, readPlanEdits } from './logic/planEdits'
import type { TaskDraft } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.links.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
/** 沒寫要不要提醒時，有時間的提前十分鐘，沒時間的當天早上。 */
const LEAD = 10

/** 讀不懂日期、已經過了的，就約不成。 */
export function readDateInvite(detail: string, today = todayKey()): TaskDraft | undefined {
  const [edit] = readPlanEdits(detail, today)
  return edit?.kind === 'add' ? { ...edit.plan, remind: edit.plan.remind ?? (edit.plan.time ? LEAD : 0) } : undefined
}
const nameOf = async (ctx: ChatLinkContext): Promise<string> => (await listCharacters()).find((c) => c.id === ctx.characterId)?.name ?? ctx.charName

export const dateInvite: InviteDef = {
  id: 'date', label: 'calendar.links.date', icon: 'calendar', detail: 'calendar.links.dateDetail', needs: true,
  card: async (_, detail) => {
    const plan = readDateInvite(detail)
    if (!plan || already((await (await repo()).getDayPlan('me', plan.date)).tasks, plan)) return
    const when = [shortDate(plan.date), hoursOf(plan)].filter(Boolean).join(' ')
    return { title: plan.name, note: when, text: `${when} ${plan.name}` }
  },
  accept: async (ctx, detail) => {
    const plan = readDateInvite(detail)
    if (!plan) throw new Error('Past date')
    await addPlan(await repo(), plan, await nameOf(ctx))
  },
}
/** 今天接下來和他約好的那件事。 */
export async function nextDate(ctx: ChatLinkContext): Promise<NowItem | undefined> {
  const now = new Date()
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const by = await nameOf(ctx)
  const plan = (await (await repo()).upcoming(todayKey(), 1)).find((k) => k.by === by && !k.done && k.date === todayKey() && (!k.time || k.time >= clock))
  return plan && { icon: 'calendar', text: t('dateToday', { name: [hoursOf(plan), plan.name].filter(Boolean).join(' ') }), link: { feature: 'calendar', screen: 'day', query: { date: plan.date } } }
}
