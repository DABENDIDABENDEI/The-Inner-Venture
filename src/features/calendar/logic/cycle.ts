// 經期推算：只看標記過的日子（第幾天的整數），算出平均週期、接下來三次的預測和每一天的階段。
import type { Phase } from '../types'

/** 起訖都包含在內。 */
export interface Run { start: number; end: number }
/** auto：從記錄算平均；關掉時用自己填的天數。 */
export interface CycleSetting { auto: boolean; cycle: number; length: number; /** 預測日前幾天提醒，0 是不提醒。 */ remind: number }

export const DEFAULT_CYCLE: CycleSetting = { auto: true, cycle: 28, length: 5, remind: 0 }
export const CYCLE_RANGE = { min: 20, max: 45 }
export const LENGTH_RANGE = { min: 2, max: 10 }
/** 合理的週期天數；中間漏記一次會變成兩倍長，不能算進平均。 */
const SANE = { min: 15, max: 60 }
/** 看最近幾次。 */
const RECENT = 6
/** 中間最多隔幾天沒標記還算同一次。 */
const GAP = 2
/** 在開始前這幾天內標記，算提早開始。 */
const LEAD = 3
/** 超過預測日這麼多天還沒來，就不再推算。 */
export const MAX_LATE = 14
const PREDICT = 3
/** 排卵日在下次開始前 14 天；易孕期是前 5 天到後 1 天。 */
const OVU = 14
const FERTILE = { before: 5, after: 1 }

/** 把標記過的日子接成一次一次的經期。 */
export function toRuns(marked: number[]): Run[] {
  const runs: Run[] = []
  for (const n of [...new Set(marked)].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1]
    if (last && n - last.end <= GAP + 1) last.end = n
    else runs.push({ start: n, end: n })
  }
  return runs
}

const average = (list: number[]): number | undefined => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : undefined)

/** 平均週期和天數；沒有足夠的記錄就用預設的。 */
export function averages(runs: Run[], today: number, set: CycleSetting): { cycle: number; length: number } {
  if (!set.auto) return { cycle: set.cycle, length: set.length }
  const gaps = runs.slice(1).map((r, i) => r.start - runs[i].start).slice(-RECENT).filter((n) => n >= SANE.min && n <= SANE.max)
  const lengths = runs.filter((r) => r.end < today).slice(-RECENT).map((r) => r.end - r.start + 1).filter((n) => n >= LENGTH_RANGE.min && n <= LENGTH_RANGE.max)
  return { cycle: average(gaps) ?? DEFAULT_CYCLE.cycle, length: average(lengths) ?? DEFAULT_CYCLE.length }
}

/** 一段週期：這次經期、原本推算的下次開始（due）、實際或預測的下次開始（next）。 */
interface Span { from: Run; due: number; next: number }
export interface Cycle {
  today: number
  marked: Set<number>
  runs: Run[]
  cycle: number
  length: number
  predicted: Run[]
  /** 比預測晚了幾天；沒晚就是 0。 */
  late: number
  spans: Span[]
}

export function readCycle(marked: number[], today: number, set: CycleSetting = DEFAULT_CYCLE): Cycle {
  const runs = toRuns(marked)
  const { cycle, length } = averages(runs, today, set)
  const spans: Span[] = runs.slice(1).flatMap((r, i) => {
    const gap = r.start - runs[i].start
    return gap >= SANE.min && gap <= SANE.max ? [{ from: runs[i], due: r.start, next: r.start }] : []
  })
  const last = runs[runs.length - 1]
  const base = { today, marked: new Set(marked), runs, cycle, length, spans }
  if (!last) return { ...base, predicted: [], late: 0 }
  const due = last.start + cycle
  const late = Math.max(0, today - due)
  if (late > MAX_LATE) return { ...base, predicted: [], late }
  const predicted = Array.from({ length: PREDICT }, (_, i) => due + late + i * cycle).map((start) => ({ start, end: start + length - 1 }))
  predicted.forEach((p, i) => spans.push({ from: i ? predicted[i - 1] : last, due: i ? p.start : due, next: p.start }))
  return { ...base, predicted, late }
}

const inside = (n: number, r: Run): boolean => n >= r.start && n <= r.end

/** 某一天的階段。標記過但還沒到的日子算預測。 */
export function phaseAt(c: Cycle, n: number): Phase {
  if (c.marked.has(n)) return n > c.today ? 'predict' : 'period'
  if (c.predicted.some((r) => inside(n, r))) return 'predict'
  const span = c.spans.find((s) => n > s.from.end && n < s.next)
  if (!span) return 'none'
  const ovu = span.due - OVU
  if (n === ovu) return 'ovu'
  if (n >= ovu - FERTILE.before && n <= ovu + FERTILE.after) return 'fertile'
  return n > ovu ? 'luteal' : 'none'
}

export type CycleStatus =
  | { kind: 'empty' }
  /** 太久沒記錄，不再推算。 */
  | { kind: 'lost' }
  | { kind: 'on'; day: number; end: number }
  | { kind: 'late'; days: number }
  | { kind: 'next'; start: number; end: number; left: number }

export function statusOf(c: Cycle): CycleStatus {
  if (!c.runs.length) return { kind: 'empty' }
  const now = c.runs.find((r) => inside(c.today, r))
  if (now && c.marked.has(c.today)) return { kind: 'on', day: c.today - now.start + 1, end: now.end }
  const [next] = c.predicted
  if (!next) return { kind: 'lost' }
  return c.late ? { kind: 'late', days: c.late } : { kind: 'next', start: next.start, end: next.end, left: next.start - c.today }
}

/** 要標記和取消標記哪幾天。range 是告訴使用者改了哪一段。 */
export interface MarkChange { on: number[]; off: number[]; range: Run }
const between = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)

/** 標記某一天：接在這次後面就補滿中間，剛好在開始前就提早開始，都不是就當作新的一次，補滿平均天數。 */
export function markOn(c: Cycle, n: number): MarkChange {
  const fresh = (a: number, b: number): MarkChange => ({ on: between(a, b).filter((x) => !c.marked.has(x)), off: [], range: { start: a, end: b } })
  const before = c.runs.filter((r) => r.start <= n).at(-1)
  if (before && n - before.start < LENGTH_RANGE.max) return fresh(Math.min(n, before.end + 1), n)
  const after = c.runs.find((r) => r.start > n)
  if (after && after.start - n <= LEAD) return fresh(n, after.start - 1)
  // 後面不遠還有一次時別接在一起。
  const room = after ? after.start - GAP - 2 : Infinity
  return fresh(n, Math.max(n, Math.min(n + c.length - 1, room)))
}

/** 取消某一天：第一天就整次取消，後面的日子連同之後的一起取消。 */
export function markOff(c: Cycle, n: number): MarkChange {
  const run = c.runs.find((r) => inside(n, r)) ?? { start: n, end: n }
  return { on: [], off: between(n, run.end).filter((x) => c.marked.has(x)), range: { start: n, end: run.end } }
}

/** 把某一天設成最後一天：取消之後的。 */
export function markLast(c: Cycle, n: number): MarkChange {
  const run = c.runs.find((r) => inside(n, r)) ?? { start: n, end: n }
  return { on: [], off: between(n + 1, run.end).filter((x) => c.marked.has(x)), range: { start: run.start, end: n } }
}
