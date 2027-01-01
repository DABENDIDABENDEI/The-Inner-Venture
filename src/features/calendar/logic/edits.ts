// 角色幫你記：把他寫的改動存進去，回傳改了哪些；已經是那樣的不動，也不算。
import { i18n, aside, everyWay } from '@/core/i18n'
import type { CalendarRepo } from '../data/repo'
import type { Mood, Task, TaskDraft } from '../types'
import { mergeBody, readBodyEdits, type BodyEdit } from './bodyEdits'
import { bodyText } from './bodyText'
import { LENGTH_RANGE, type Run } from './cycle'
import { shortDate, todayKey, toKey, toNum } from './dates'
import { hoursOf, shifted } from './hours'
import { already, findPlan, readPlanEdits, type PlanEdit } from './planEdits'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.${key}`, args)
/** 改計劃時，找前幾天到之後多久的。 */
const BEFORE = 7
const AFTER = 400
export const MOODS: Mood[] = ['happy', 'excited', 'calm', 'love', 'tired', 'sad', 'angry']

const nameOf = (k: Pick<Task, 'date' | 'time' | 'end' | 'name'>): string => [shortDate(k.date), hoursOf(k), k.name].filter(Boolean).join(' ')
const draftOf = ({ id, date, since, name, time, end, note, repeat, remind, by }: Task): TaskDraft => ({ id, date: since ?? date, name, time, end, note, repeat, remind, by })

export async function addPlan(repo: CalendarRepo, plan: TaskDraft, by: string): Promise<string | undefined> {
  const old = already((await repo.getDayPlan('me', plan.date)).tasks, plan)
  if (!old) {
    await repo.saveTask('me', { ...plan, by })
    return t('links.did.add', { name: nameOf(plan) + aside(plan.repeat && t(`repeat.${plan.repeat}`)) })
  }
  const next = { ...draftOf(old), time: plan.time ?? old.time, end: plan.end ?? shifted(old, plan.time ?? old.time), repeat: plan.repeat ?? old.repeat, remind: plan.remind ?? old.remind }
  if (next.time === old.time && next.end === old.end && next.repeat === old.repeat && next.remind === old.remind) return undefined
  await repo.saveTask('me', next)
  return t('links.did.change', { name: nameOf({ ...next, date: old.date }) })
}
async function movePlan(repo: CalendarRepo, old: Task, date = old.date, time = old.time, end = shifted(old, time)): Promise<string | undefined> {
  if (date === old.date && time === old.time && end === old.end) return undefined
  // 重複的計劃換日期，只換這一次。
  if (old.repeat && date !== old.date) {
    await repo.removeTask(old.id, old.date)
    await repo.saveTask('me', { ...draftOf(old), id: undefined, date, time, end, repeat: undefined })
  } else await repo.saveTask('me', { ...draftOf(old), time, end, ...(old.repeat ? {} : { date }) })
  return t('links.did.change', { name: nameOf({ name: old.name, date, time, end }) })
}
async function editPlan(repo: CalendarRepo, edit: Exclude<PlanEdit, { kind: 'add' }>, by: string): Promise<string | undefined> {
  const day = edit.kind === 'move' ? edit.from : edit.date
  const plans = day ? (await repo.getDayPlan('me', day)).tasks : await repo.upcoming(toKey(toNum(todayKey()) - BEFORE), AFTER)
  const old = findPlan(plans, edit.name)
  if (!old) return undefined
  if (edit.kind === 'move') return movePlan(repo, old, edit.date, edit.time, edit.end)
  if (edit.kind === 'done' && old.done) return undefined
  // 重複的計劃，有寫日期只取消那一天。
  if (edit.kind === 'done') await repo.toggleTask(old.id, old.date, by)
  else await repo.removeTask(old.id, edit.date)
  return t(`links.did.${edit.kind}`, { name: nameOf(old) })
}
export async function editPlans(repo: CalendarRepo, text: string, by: string): Promise<string[]> {
  const did: string[] = []
  for (const edit of readPlanEdits(text, todayKey())) {
    const what = edit.kind === 'add' ? await addPlan(repo, edit.plan, by) : await editPlan(repo, edit, by)
    if (what) did.push(what)
  }
  return did
}

const runAt = (runs: Run[], n: number): Run | undefined => runs.find((r) => n >= r.start && n <= r.end)
/** 開始、結束、取消。已經是那樣就沒有。 */
async function editPeriod(repo: CalendarRepo, { date, kind }: BodyEdit): Promise<string | undefined> {
  const n = toNum(date)
  const runs = (await repo.cycle()).history
  const run = runAt(runs, n)
  if (kind === 'on') {
    if (run) return undefined
    await repo.setPeriod(date, 'on')
  } else if (kind === 'off') {
    if (!run) return undefined
    await repo.setPeriod(date, 'off')
  } else {
    const last = run ?? runs.find((r) => r.end < n && n - r.start < LENGTH_RANGE.max)
    if (!last || last.end === n) return undefined
    await repo.setPeriod(date, last.end < n ? 'on' : 'last')
  }
  return t(`links.did.${kind}`, { day: shortDate(date) })
}
async function editBody(repo: CalendarRepo, { date, body }: BodyEdit): Promise<string | undefined> {
  // 流量只有經期那幾天才有。
  const inside = !!runAt((await repo.cycle()).history, toNum(date))
  const next = mergeBody((await repo.getDayPlan('me', date)).body, inside ? body : { ...body, flow: undefined })
  if (!next) return undefined
  await repo.setBody(date, next)
  return `${shortDate(date)} ${bodyText(next, 'comma')}`
}
export async function editCycle(repo: CalendarRepo, text: string): Promise<string[]> {
  const did: string[] = []
  for (const edit of readBodyEdits(text, todayKey())) {
    did.push(...[edit.kind && await editPeriod(repo, edit), await editBody(repo, edit)].filter((x) => !!x) as string[])
  }
  return did
}

export async function editMood(repo: CalendarRepo, text: string): Promise<string | false> {
  const mood = MOODS.find((m) => everyWay(`calendar.moods.${m}`).some((x) => text.toLowerCase().includes(x.toLowerCase())))
  if (!mood || (await repo.getDayPlan('me', todayKey())).mood === mood) return false
  await repo.setMood('me', todayKey(), mood)
  return t(`moods.${mood}`)
}
