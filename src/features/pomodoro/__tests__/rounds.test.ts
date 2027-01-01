import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { on } from '@/core/events'
import { writeSetting } from '@/core/storage'
import type { PomoRecord } from '../types'
import { dayOf, totalOf } from '../logic/records'
import { options } from '../logic/options'
import { finish, onEnd } from '../logic/rounds'
import { timer } from '../logic/timer'

const rows: PomoRecord[] = []
const repo = {
  record: async (minutes: number, full: boolean, at: number) => {
    const row: PomoRecord = { id: String(rows.length), at, minutes, full, task: options.value.task }
    rows.push(row)
    return row
  },
}
vi.mock('@/core/feature', async (load) => ({ ...(await load<object>()), loadRepo: async () => repo }))
const today = () => totalOf(rows, dayOf(Date.now()))
const heard: { task: string; minutes: number; plan?: string }[] = []
let off: () => void
beforeEach(() => {
  heard.length = 0
  off = on('pomodoro:finished', (e) => { heard.push(e) })
  rows.length = 0
  localStorage.clear()
  options.value = { task: ' 画画 ', focus: 45, rest: 10, every: 0, long: 20, auto: false, noise: 'fire' }
})
afterEach(() => { off(); timer.reset(0) })

describe('一輪結束', () => {
  it('走完：記錄、通知、換成休息但不自動開始', async () => {
    onEnd('focus', 45 * 60, Date.now())
    await vi.waitFor(() => expect(heard).toHaveLength(1))
    expect(heard[0]).toMatchObject({ task: '画画', minutes: 45 })
    expect(today()).toEqual({ done: 1, minutes: 45 })
    expect([timer.mode.value, timer.left.value, timer.running.value]).toEqual(['rest', 600, false])
    onEnd('rest', 600, Date.now())
    expect([timer.mode.value, timer.left.value]).toEqual(['focus', 2700])
    expect(today()).toEqual({ done: 1, minutes: 45 })
  })
  it('每兩輪休息久一點；自動接著開始，關著的時候走完的不接', () => {
    options.value = { ...options.value, every: 2, auto: true }
    const rests = [1, 2, 3].map(() => {
      onEnd('focus', 2700, Date.now())
      const seconds = timer.left.value
      expect([timer.mode.value, timer.running.value]).toEqual(['rest', true])
      onEnd('rest', seconds, Date.now())
      expect([timer.mode.value, timer.running.value]).toEqual(['focus', true])
      return seconds
    })
    expect(rests).toEqual([600, 1200, 600])
    onEnd('focus', 2700, Date.now() - 3_600_000)
    expect(timer.running.value).toBe(false)
  })
  it('選了今天的計劃才帶著計劃；過了一天就不算', async () => {
    options.value = { ...options.value, plan: { id: 'k', date: dayOf(Date.now()) } }
    onEnd('focus', 1500, Date.now())
    await vi.waitFor(() => expect(heard).toHaveLength(1))
    options.value = { ...options.value, plan: { id: 'k', date: '2020-01-01' } }
    onEnd('focus', 1500, Date.now())
    await vi.waitFor(() => expect(heard).toHaveLength(2))
    expect(heard.map((e) => e.plan)).toEqual(['k', undefined])
  })
  it('自己填的時長收在範圍裡', () => {
    options.value = { ...options.value, focus: 500, rest: 0, every: 1 }
    expect([options.value.focus, options.value.rest, options.value.every]).toEqual([180, 1, 2])
  })
  it('提早結束：滿一分鐘才記，不算一輪', async () => {
    timer.ready('focus', 1500)
    timer.left.value = 1500 - 59
    await finish()
    expect(rows).toHaveLength(0)
    timer.ready('focus', 1500)
    timer.left.value = 1500 - 130
    await finish()
    expect(today()).toEqual({ done: 0, minutes: 2 })
    expect(timer.begun.value).toBe(false)
    timer.ready('rest', 300)
    timer.left.value = 10
    await finish()
    expect(rows).toHaveLength(1)
    expect(timer.mode.value).toBe('focus')
  })
  it('關掉的時候走完的，重新開啟時算在結束的那個時間', () => {
    const end = Date.now() - 3_600_000
    writeSetting('pomodoro.timer', { mode: 'focus', total: 1500, left: 1500, endsAt: end })
    const done = vi.fn()
    timer.restore(done)
    expect(done).toHaveBeenCalledWith('focus', 1500, end)
    expect(timer.running.value).toBe(false)
  })
})
