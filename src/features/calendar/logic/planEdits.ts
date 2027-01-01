// 角色對計劃的改動，一行一件：「2027-01-03 19:30 看電影（每週，提前 1 小時提醒）」是新增，前面寫「完成：」「取消：」「改：」就是改原本的。看不懂的行不理。
import type { Task, TaskDraft } from '../types'
import { readDate, toKey, toNum } from './dates'
import type { Lead } from './remind'
import type { Repeat } from './repeat'

export type PlanEdit =
  | { kind: 'add'; plan: TaskDraft }
  | { kind: 'done' | 'drop'; name: string; date?: string }
  | { kind: 'move'; name: string; from?: string; date?: string; time?: string; end?: string }

const MOST = 5
const LONGEST = 40
const DAY = /(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?/
const TIME = /(\d{1,2})[:：](\d{2})(?:\s*(?:[-–—~～]|到|至)\s*(\d{1,2})[:：](\d{2}))?/
const clockOf = (hh?: string, mm?: string): string | undefined => (hh && Number(hh) < 24 && Number(mm) < 60 ? `${hh.padStart(2, '0')}:${mm}` : undefined)
const NEAR: [RegExp, number][] = [[/今天|今日/, 0], [/昨天|昨日/, -1], [/前天/, -2], [/后天|後天/, 2], [/明天|明日/, 1]]
const REPEAT: [RegExp, Repeat][] = [[/工作日|平日/, 'weekday'], [/每[天日]/, 'day'], [/每[个個]?(?:周|週|星期|礼拜|禮拜)/, 'week'], [/每[个個]?月/, 'month'], [/每年/, 'year']]
const LEAD: [RegExp, Lead][] = [[/10\s*分/, 10], [/(?:1|一)\s*(?:个|個)?(?:小时|小時)/, 60], [/(?:1|一)\s*天/, 1440], [/准时|準時|提醒/, 0]]
const MARKS: [RegExp, 'done' | 'drop' | 'move'][] = [[/^(?:完成|做完)了?\s*[：:]\s*/, 'done'], [/^(?:取消|删除|刪除|划掉|劃掉)\s*[：:]\s*/, 'drop'], [/^(?:改|更改|修改|改期|改到)\s*[：:]\s*/, 'move']]
const pick = <T>(list: [RegExp, T][], text: string): T | undefined => list.find(([word]) => word.test(text))?.[1]

/** 一行裡的日期（也看得懂「今天」「昨天」）和時間（可以寫幾點到幾點），rest 是剩下的字。 */
export function readWhen(line: string, today: string): { date?: string; time?: string; end?: string; rest: string } {
  const full = DAY.exec(line)
  const near = full ? undefined : pick(NEAR, line)
  const date = full ? readDate(full.slice(1, 4).join('-')) : near === undefined ? undefined : toKey(toNum(today) + near)
  // 先拿掉日期，免得「2027-01-03」的減號被當成幾點到幾點。
  const [found, hh, mm, endHh, endMm] = TIME.exec(full ? line.replace(full[0], ' ') : line) ?? []
  const time = clockOf(hh, mm)
  const end = time ? clockOf(endHh, endMm) : undefined
  const word = full ? full[0] : NEAR.find(([w]) => near !== undefined && w.test(line))?.[0]
  const rest = (word ? line.replace(word, ' ') : line).replace(found ? TIME : /$^/, ' ')
  return { date, time, ...(end && end !== time ? { end } : {}), rest: rest.replace(/\s+/g, ' ').replace(/^[\s，,：:、-]+|[\s，,：:、]+$/g, '') }
}

function readAdd(line: string, today: string): PlanEdit | undefined {
  // 最後面的括號裡寫重複和提醒；不是寫這些的，就還是名稱的一部分。
  const [tail, extra = ''] = /[（(]([^（()）]*)[)）]\s*$/.exec(line) ?? []
  const [repeat, remind] = [pick(REPEAT, extra), /提醒/.test(extra) ? pick(LEAD, extra) : undefined]
  const { date, time, end, rest } = readWhen(tail && (repeat || remind !== undefined) ? line.slice(0, -tail.length) : line, today)
  if (!date || date < today || !rest) return undefined
  return { kind: 'add', plan: { date, time, ...(end ? { end } : {}), name: rest.slice(0, LONGEST), ...(repeat ? { repeat } : {}), ...(remind === undefined ? {} : { remind }) } }
}

export function readPlanEdits(text: string, today: string): PlanEdit[] {
  return text.split('\n').flatMap((raw): PlanEdit[] => {
    const line = raw.replace(/^\s*(?:[-*•·]|\d+[.、)])\s+/, '').replace(/^新增\s*[：:]\s*/, '').trim()
    const mark = MARKS.find(([word]) => word.test(line))
    if (!mark) return [readAdd(line, today)].filter((x) => !!x)
    const body = line.replace(mark[0], '')
    if (mark[1] !== 'move') {
      const { date, rest } = readWhen(body, today)
      return rest ? [{ kind: mark[1], name: rest, date }] : []
    }
    const [name, to] = body.split(/\s*(?:→|->|=>|➡️?|改到|改成)\s*/)
    const { date, time, end } = readWhen(to ?? '', today)
    const old = readWhen(name, today)
    return old.rest && (date || time) && !(date && date < today) ? [{ kind: 'move', name: old.rest, from: old.date, date, time, ...(end ? { end } : {}) }] : []
  }).slice(0, MOST)
}

const bare = (s: string): string => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
const same = (a: string, b: string): boolean => bare(a) === bare(b)
/** 名稱不一定一字不差，包含也算。 */
export const alike = (a: string, b: string): boolean => same(a, b) || (Math.min(bare(a).length, bare(b).length) > 1 && (bare(a).includes(bare(b)) || bare(b).includes(bare(a))))

/** 要新增的那件是不是已經有了：同一天、同樣的名稱；名稱只有部分一樣時，時間也要對得上。 */
export const already = (plans: Task[], plan: TaskDraft): Task | undefined =>
  plans.find((k) => same(k.name, plan.name)) ?? plans.find((k) => alike(k.name, plan.name) && (!k.time || !plan.time || k.time === plan.time))
/** 要改的是哪一件：完全一樣的優先，還沒做完的優先。 */
export function findPlan(plans: Task[], name: string): Task | undefined {
  const order = [...plans.filter((k) => !k.done), ...plans.filter((k) => k.done)]
  return order.find((k) => same(k.name, name)) ?? order.find((k) => alike(k.name, name))
}
