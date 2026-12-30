import { describe, it, expect } from 'vitest'
import { readDate, shortDate, toKey, toNum } from '../logic/dates'
import { averages, DEFAULT_CYCLE, markLast, markOff, markOn, phaseAt, readCycle, statusOf, toRuns } from '../logic/cycle'

const n = toNum
const span = (start: string, days: number): number[] => Array.from({ length: days }, (_, i) => n(start) + i)
const keys = (list: number[]): string[] => list.map(toKey)

describe('日期', () => {
  it('跨月、跨年、閏日', () => {
    expect(toKey(n('2026-12-31') + 1)).toBe('2027-01-01')
    expect(toKey(n('2028-02-28') + 1)).toBe('2028-02-29')
    expect(shortDate('2026-01-05')).toBe('1/5')
  })
  it('網址的日期沒補零也看得懂，不存在的日期不算', () => {
    expect(readDate('2026-1-5')).toBe('2026-01-05')
    expect([readDate('2026-02-30'), readDate('x'), readDate(undefined)]).toEqual([undefined, undefined, undefined])
  })
})

describe('經期記錄', () => {
  it('中間隔兩天以內算同一次', () => {
    expect(toRuns([n('2026-12-01'), n('2026-12-04'), n('2026-12-08')]).map((r) => [toKey(r.start), toKey(r.end)]))
      .toEqual([['2026-12-01', '2026-12-04'], ['2026-12-08', '2026-12-08']])
  })
  it('用最近幾次算平均，漏記一次造成的長間隔不算', () => {
    const runs = toRuns([...span('2026-07-01', 4), ...span('2026-09-01', 4), ...span('2026-10-01', 6), ...span('2026-10-31', 6)])
    expect(averages(runs, n('2026-11-20'), DEFAULT_CYCLE)).toEqual({ cycle: 30, length: 5 })
  })
  it('還沒結束的那次不算進平均天數；只有一次時週期用 28 天', () => {
    expect(averages(toRuns(span('2026-12-01', 2)), n('2026-12-02'), DEFAULT_CYCLE)).toEqual({ cycle: 28, length: 5 })
  })
  it('自己填的天數優先', () => {
    expect(averages(toRuns(span('2026-12-01', 4)), n('2026-12-20'), { auto: false, cycle: 33, length: 6, remind: 0 })).toEqual({ cycle: 33, length: 6 })
  })
})

describe('推算', () => {
  const c = readCycle(span('2026-12-01', 5), n('2026-12-10'))
  const phase = (key: string) => phaseAt(c, n(key))

  it('沒有記錄就什麼都不推算', () => {
    const none = readCycle([], n('2026-12-10'))
    expect([phaseAt(none, n('2026-12-10')), none.predicted.length, statusOf(none).kind]).toEqual(['none', 0, 'empty'])
  })
  it('預測接下來三次', () => {
    expect(c.predicted.map((r) => `${toKey(r.start)}~${toKey(r.end)}`)).toEqual(['2026-12-29~2027-01-02', '2027-01-26~2027-01-30', '2027-02-23~2027-02-27'])
    expect(statusOf(c)).toEqual({ kind: 'next', start: n('2026-12-29'), end: n('2027-01-02'), left: 19 })
  })
  it('每一天的階段', () => {
    expect([phase('2026-11-30'), phase('2026-12-05'), phase('2026-12-06'), phase('2026-12-10'), phase('2026-12-15'), phase('2026-12-16'), phase('2026-12-17'), phase('2026-12-29')])
      .toEqual(['none', 'period', 'none', 'fertile', 'ovu', 'fertile', 'luteal', 'predict'])
    expect(phase('2027-01-12')).toBe('ovu')
  })
  it('標記過但還沒到的日子是預測', () => {
    const now = readCycle(span('2026-12-01', 5), n('2026-12-03'))
    expect([phaseAt(now, n('2026-12-03')), phaseAt(now, n('2026-12-04'))]).toEqual(['period', 'predict'])
    expect(statusOf(now)).toEqual({ kind: 'on', day: 3, end: n('2026-12-05') })
  })
  it('推遲時預測從今天開始，排卵日不會跟著往後跑', () => {
    const late = readCycle(span('2026-12-01', 5), n('2027-01-01'))
    expect(statusOf(late)).toEqual({ kind: 'late', days: 3 })
    expect(toKey(late.predicted[0].start)).toBe('2027-01-01')
    expect([phaseAt(late, n('2026-12-15')), phaseAt(late, n('2026-12-31'))]).toEqual(['ovu', 'luteal'])
  })
  it('推遲超過兩週就不再推算', () => {
    const lost = readCycle(span('2026-12-01', 5), n('2027-01-13'))
    expect([statusOf(lost).kind, lost.predicted.length, phaseAt(lost, n('2027-01-13'))]).toEqual(['lost', 0, 'none'])
  })
  it('以前的週期用實際的下一次來算', () => {
    const past = readCycle([...span('2026-10-01', 5), ...span('2026-10-31', 5)], n('2026-11-10'))
    expect(phaseAt(past, n('2026-10-17'))).toBe('ovu')
  })
})

describe('標記', () => {
  const empty = readCycle([], n('2026-12-10'))
  const c = readCycle(span('2026-12-01', 5), n('2026-12-10'))
  it('新的一次補滿平均天數', () => {
    expect(keys(markOn(empty, n('2026-12-10')).on)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'])
  })
  it('接在後面的補滿中間，剛好在前面的提早開始', () => {
    expect(keys(markOn(c, n('2026-12-07')).on)).toEqual(['2026-12-06', '2026-12-07'])
    expect(keys(markOn(c, n('2026-11-29')).on)).toEqual(['2026-11-29', '2026-11-30'])
  })
  it('補以前的一次時不會接到後面那次', () => {
    const { on } = markOn(c, n('2026-11-26'))
    expect(keys(on)).toEqual(['2026-11-26', '2026-11-27'])
    expect(toRuns([...c.marked, ...on])).toHaveLength(2)
  })
  it('中間漏標的那天可以補', () => {
    const holed = readCycle([n('2026-12-01'), n('2026-12-02'), n('2026-12-04')], n('2026-12-10'))
    expect(keys(markOn(holed, n('2026-12-03')).on)).toEqual(['2026-12-03'])
  })
  it('取消第一天是整次取消，取消後面的連同之後一起', () => {
    expect(markOff(c, n('2026-12-01')).off).toHaveLength(5)
    expect(keys(markOff(c, n('2026-12-04')).off)).toEqual(['2026-12-04', '2026-12-05'])
  })
  it('設成最後一天只留到那天', () => {
    expect(keys(markLast(c, n('2026-12-03')).off)).toEqual(['2026-12-04', '2026-12-05'])
  })
})
