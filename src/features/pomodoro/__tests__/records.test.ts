import { describe, expect, it } from 'vitest'
import { byDay, dayOf, togetherWith, totalOf } from '../logic/records'
import { samplesOf } from '../logic/noise-samples'
import { NOISES, type PomoRecord } from '../types'

const at = (d: number, h: number): number => new Date(2026, 11, d, h).getTime()
const row = (id: string, when: number, minutes: number, full = true, characterId = 'a'): PomoRecord => ({ id, at: when, minutes, full, task: '画画', characterId })
const rows = [row('4', at(12, 9), 25, true, 'b'), row('3', at(11, 22), 7, false), row('2', at(11, 10), 25), row('1', at(11, 9), 45)]

describe('專注記錄', () => {
  it('提早結束的算時間，不算一輪', () => {
    expect(totalOf(rows, dayOf(at(11, 0)))).toEqual({ done: 2, minutes: 77 })
    expect(totalOf(rows, '2026-12-13')).toEqual({ done: 0, minutes: 0 })
  })
  it('每位角色各自累計；沒有角色時是 0', () => {
    expect(togetherWith(rows, 'a')).toBe(77)
    expect(togetherWith(rows, 'b')).toBe(25)
    expect(togetherWith(rows, undefined)).toBe(0)
  })
  it('照日期分組，新的在前面', () => {
    expect(byDay(rows).map((d) => [d.day, d.rows.length, d.minutes])).toEqual([['2026-12-12', 1, 25], ['2026-12-11', 3, 77]])
  })
})

describe('白噪音', () => {
  /** 固定的亂數，結果每次一樣。 */
  const random = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
  it.each(NOISES)('%s 有聲音、不破音，頭尾接得起來', (noise) => {
    const out = samplesOf(noise, 8000, 4, random())
    expect(out).toHaveLength(32000)
    const loud = Math.sqrt(out.reduce((n, v) => n + v * v, 0) / out.length)
    expect(loud).toBeGreaterThan(0.02)
    expect(loud).toBeLessThan(0.5)
    expect(out.every((v) => Math.abs(v) <= 1)).toBe(true)
    expect(Math.abs(out[0] - out[out.length - 1])).toBeLessThan(0.35)
  })
})
