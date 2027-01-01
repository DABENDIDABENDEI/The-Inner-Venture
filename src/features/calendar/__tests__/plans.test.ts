// 農曆、節日、重複、提醒、角色加的計劃：只有計算，不碰存檔。
import { describe, expect, it } from 'vitest'
import { commonSigns } from '../logic/body'
import { toKey, toNum } from '../logic/dates'
import { festivalsAt } from '../logic/festivals'
import { hoursOf, lengthOf, nextDay, shifted, shortLength } from '../logic/hours'
import { lunarOf } from '../logic/lunar'
import { readPlanEdits } from '../logic/planEdits'
import { dueTasks, duePeriod } from '../logic/remind'
import { occursOn, onDay, type Repeat } from '../logic/repeat'
import type { Task } from '../types'

const at = (text: string): number => new Date(text).getTime()
const task = (more: Partial<Task>): Task => ({ id: 'a', ownerId: 'me', date: '2026-12-28', name: '計劃', done: false, createdAt: 0, ...more })

describe('農曆和節日', () => {
  it('春節在正確的日期，包括瀏覽器內建農曆會算錯的 2027 年', () => {
    const spring = { 2020: '01-25', 2024: '02-10', 2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2033: '01-31', 2034: '02-19', 2050: '01-23', 2060: '02-02' }
    for (const [year, day] of Object.entries(spring)) {
      expect(festivalsAt(`${year}-${day}`)).toContain('spring')
      expect(lunarOf(toNum(`${year}-${day}`))).toMatchObject({ month: 1, day: 1, leap: false })
      if (year !== '2020') expect(festivalsAt(toKey(toNum(`${year}-${day}`) - 1))).toContain('eve')
    }
  })
  it('其他節日；閏月不重複過節', () => {
    const days = { '2025-08-29': 'qixi', '2026-06-19': 'dragon', '2027-09-15': 'moon', '2026-09-25': 'moon', '2026-12-22': 'dongzhi', '2027-04-05': 'qingming', '2028-04-04': 'qingming', '2027-05-09': 'mother', '2027-05-20': 'love' }
    for (const [day, name] of Object.entries(days)) expect(festivalsAt(day)).toEqual([name])
    expect(lunarOf(toNum('2025-08-01'))).toMatchObject({ month: 6, day: 8, leap: true })
    expect([lunarOf(toNum('2019-12-31')), lunarOf(toNum('2062-01-01'))]).toEqual([undefined, undefined])
  })
  it('2020 到 2060 年每一天都接得上', () => {
    for (let n = toNum('2020-01-26'); n < toNum('2061-01-01'); n++) {
      const [a, b] = [lunarOf(n - 1)!, lunarOf(n)!]
      if (b.day !== (a.last ? 1 : a.day + 1)) expect.fail(toKey(n))
    }
  })
})

describe('重複', () => {
  const on = (repeat: Repeat, date: string, days: string[]) => days.filter((d) => occursOn({ date, repeat }, d))
  it('每天、工作日、每週', () => {
    const week = ['2026-12-27', '2026-12-28', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']
    expect(on('day', '2026-12-28', week)).toEqual(week.slice(1))
    expect(on('weekday', '2026-12-28', week)).toEqual(['2026-12-28', '2027-01-01', '2027-01-04'])
    expect(on('week', '2026-12-28', week)).toEqual(['2026-12-28', '2027-01-04'])
  })
  it('每月和每年：沒有那一天就用最後一天', () => {
    expect(on('month', '2026-12-31', ['2027-01-30', '2027-01-31', '2027-02-27', '2027-02-28', '2028-02-28', '2028-02-29', '2027-04-30'])).toEqual(['2027-01-31', '2027-02-28', '2028-02-29', '2027-04-30'])
    expect(on('year', '2024-02-29', ['2024-02-28', '2025-02-28', '2025-03-01', '2028-02-28', '2028-02-29'])).toEqual(['2025-02-28', '2028-02-29'])
  })
  it('刪掉的那天沒有，做完只算那一天', () => {
    const daily = task({ repeat: 'day', skip: ['2026-12-29'], doneOn: ['2026-12-30'] })
    expect([occursOn(daily, '2026-12-29'), onDay(daily, '2026-12-30').done, onDay(daily, '2026-12-31')]).toEqual([false, true, expect.objectContaining({ done: false, date: '2026-12-31', since: '2026-12-28' })])
  })
})

describe('幾點到幾點', () => {
  it('沒有結束時間就只寫開始；跨過半夜是隔天；換開始時間時一樣長', () => {
    expect([hoursOf({}), hoursOf({ time: '19:30' }), hoursOf({ time: '19:30', end: '21:00' })]).toEqual(['', '19:30', '19:30–21:00'])
    expect([180, 90, 45, 0].map(shortLength)).toEqual(['3h', '1h30m', '45m', ''])
    expect([lengthOf({ time: '23:00', end: '01:30' }), nextDay({ time: '23:00', end: '01:30' }), lengthOf({ time: '09:00' })]).toEqual([150, true, 0])
    expect([shifted({ time: '19:30', end: '21:00' }, '23:00'), shifted({ time: '19:30' }, '20:00'), shifted({ time: '19:30', end: '21:00' })]).toEqual(['00:30', undefined, undefined])
  })
})

describe('提醒', () => {
  const names = (tasks: Task[], from: string, to: string) => dueTasks(tasks, at(from), at(to)).map((x) => [x.name, x.date])
  it('照提前多久算；做完的、沒設提醒的不提醒，同一次只提醒一次', () => {
    const movie = task({ name: '電影', time: '19:30', remind: 60 })
    expect(names([movie], '2026-12-28T18:29:50', '2026-12-28T18:30:00')).toEqual([['電影', '2026-12-28']])
    expect(names([movie], '2026-12-28T18:30:00', '2026-12-28T20:00:00')).toEqual([])
    expect(names([{ ...movie, done: true }, { ...movie, remind: undefined }], '2026-12-28T00:00', '2026-12-29T00:00')).toEqual([])
  })
  it('沒填時間的早上 9 點；提前一天的前一天提醒；重複的每次都提醒', () => {
    expect(names([task({ remind: 0 })], '2026-12-28T08:59', '2026-12-28T09:00')).toHaveLength(1)
    expect(names([task({ remind: 1440, time: '00:10' })], '2026-12-27T00:00', '2026-12-27T00:20')).toEqual([['計劃', '2026-12-28']])
    expect(names([task({ remind: 0, time: '08:00', repeat: 'day', doneOn: ['2026-12-29'] })], '2026-12-28T07:00', '2026-12-30T09:00')).toEqual([['計劃', '2026-12-28'], ['計劃', '2026-12-30']])
  })
  it('經期在預測日前幾天的早上', () => {
    const next = { start: toNum('2027-01-05'), end: toNum('2027-01-09') }
    expect(duePeriod(next, 2, at('2027-01-03T08:00'), at('2027-01-03T09:00'))).toMatchObject([{ kind: 'period', date: '2027-01-05' }])
    expect([duePeriod(next, 0, 0, at('2027-02-01T00:00')), duePeriod(undefined, 2, 0, at('2027-02-01T00:00'))]).toEqual([[], []])
  })
})

describe('角色寫的計劃', () => {
  const read = (text: string) => readPlanEdits(text, '2026-12-28')
  it('新增：讀日期、時間和名稱；過去的、看不懂的不加', () => {
    expect(read('2027-01-03 19:30 一起看電影\n- 2027/1/5 去海邊\n2027年2月14日 20：00，吃飯\n明天 9:00 開會')).toEqual([
      { date: '2027-01-03', time: '19:30', name: '一起看電影' }, { date: '2027-01-05', time: undefined, name: '去海邊' },
      { date: '2027-02-14', time: '20:00', name: '吃飯' }, { date: '2026-12-29', time: '09:00', name: '開會' },
    ].map((plan) => ({ kind: 'add', plan })))
    expect(read('2026-01-01 過去的\n改天吧\n2027-02-30 沒有這天\n2027-03-01')).toEqual([])
  })
  it('新增和改時間：可以寫幾點到幾點', () => {
    expect(read('2027-01-03 19:30-21:00 看電影\n明天 9:00～10:30 開會\n2027-01-04 20:00 到 20:00 散步\n改：看電影 → 2027-01-04 20:00–22:15')).toEqual([
      { kind: 'add', plan: { date: '2027-01-03', time: '19:30', end: '21:00', name: '看電影' } },
      { kind: 'add', plan: { date: '2026-12-29', time: '09:00', end: '10:30', name: '開會' } },
      { kind: 'add', plan: { date: '2027-01-04', time: '20:00', name: '散步' } },
      { kind: 'move', name: '看電影', from: undefined, date: '2027-01-04', time: '20:00', end: '22:15' },
    ])
  })
  it('新增：最後的括號是重複和提醒，寫別的就還是名稱', () => {
    const plans = read('2026-12-28 09:00 吃藥（每天，提前 10 分鐘提醒）\n2027-01-04 开会（每周，准时提醒）\n2027-05-20 生日（每年，提前 1 天提醒）\n2027-01-05 吃飯（和小美）').map((x) => x.kind === 'add' && [x.plan.name, x.plan.repeat, x.plan.remind])
    expect(plans).toEqual([['吃藥', 'day', 10], ['开会', 'week', 0], ['生日', 'year', 1440], ['吃飯（和小美）', undefined, undefined]])
  })
  it('完成、取消、改時間', () => {
    expect(read('完成：看电影\n取消：2027-01-03 吃藥\n改：看电影 → 2027-01-04 20:00\n更改：2027-01-05 吃飯 改到 18:30\n改：看电影\n改：看電影 → 2020-01-01')).toEqual([
      { kind: 'done', name: '看电影', date: undefined }, { kind: 'drop', name: '吃藥', date: '2027-01-03' },
      { kind: 'move', name: '看电影', from: undefined, date: '2027-01-04', time: '20:00' }, { kind: 'move', name: '吃飯', from: '2027-01-05', date: undefined, time: '18:30' },
    ])
  })
  it('常見症狀：出現兩天以上的，多的在前面', () => {
    expect(commonSigns([{ signs: ['back', 'tired'] }, { signs: ['tired'] }, { signs: ['tired', 'back'] }, { signs: ['acne'] }, { pain: 2 }])).toEqual([{ sign: 'tired', days: 3 }, { sign: 'back', days: 2 }])
  })
})
