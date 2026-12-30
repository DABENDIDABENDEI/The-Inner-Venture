// 每個人的筆跡：角色第一次寫日記或寫信時自己選，之後在哪裡寫都一樣；你的是 me。沒選過就照 id 給一種固定的。
import { hashOf } from '@/core/scenes'
import { readSetting, writeSetting } from '@/core/storage'
import { shallowRef } from 'vue'
import { HANDS, INKS, PAPERS, TAPES, type Ink, type Paper, type Pen, type Sheet } from './types'

const KEY = 'paper.pens'
const pens = shallowRef<Record<string, Pen>>(readSetting(KEY, {}))
/** 白色和金色只看得清楚在深色的紙上，其他顏色相反。 */
const LIGHT: Ink[] = ['white', 'gold']
const DARK_INKS = INKS.filter((x) => !LIGHT.includes(x))

export const hasPen = (id: string): boolean => !!pens.value[id]
export function penOf(id: string): Pen {
  const n = hashOf(id)
  return pens.value[id] ?? (id === 'me' ? { hand: 'neat', ink: 'blue' } : { hand: HANDS[n % HANDS.length], ink: DARK_INKS[n % DARK_INKS.length] })
}
export function setPen(id: string, patch: Partial<Pen>): void {
  pens.value = { ...pens.value, [id]: { ...penOf(id), ...patch } }
  writeSetting(KEY, pens.value)
}
/** 寫在這張紙上真正用的墨水。 */
export const inkOn = (paper: Paper, ink: Ink): Ink => (paper === 'night') === LIGHT.includes(ink) ? ink : paper === 'night' ? 'white' : 'black'

const pick = <T extends string>(all: readonly T[], v: unknown): T | undefined => all.find((x) => x === String(v ?? '').trim().toLowerCase())
/** 角色自己選的，不認得的就略過。 */
export function readPen(r: Record<string, unknown>): Partial<Pen> {
  const [hand, ink] = [pick(HANDS, r.hand), pick(INKS, r.ink)]
  return { ...(hand ? { hand } : {}), ...(ink ? { ink } : {}) }
}
export const readSheet = (r: Record<string, unknown>, base: Sheet): Sheet => ({ paper: pick(PAPERS, r.paper) ?? base.paper, tape: pick(TAPES, r.tape) ?? base.tape })
export const sheetFor = (id: string): Sheet => {
  const n = hashOf(`${id}/sheet`)
  return { paper: (['lined', 'grid', 'dot', 'plain'] as const)[n % 4], tape: TAPES[1 + (n % (TAPES.length - 1))] }
}
