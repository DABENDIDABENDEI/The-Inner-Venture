// 一筆現在是什麼情況：標籤上寫什麼、什麼顏色、看不看得到金額。卡片和打開後的場景共用。
import type { Deal } from '../types'
import { canTake, partsOf, taken } from './deals'

/** act 要你去點，wait 等著，ok 完成，off 退回或過期。 */
export type Tone = 'act' | 'wait' | 'ok' | 'off'
export interface State { tone: Tone; key: string; args?: Record<string, unknown> }
const END = { done: 'ok', back: 'off', late: 'off' } as const

function group(d: Deal, now: number): State {
  const rows = taken(d, now)
  if (rows.some((x) => x.who === 'me')) return { tone: 'ok', key: 'red.done' }
  if (canTake(d, 'me')) return { tone: 'act', key: 'red.open' }
  if (d.state === 'back' || d.state === 'late') return { tone: 'off', key: `red.${d.state}` }
  const all = rows.length >= partsOf(d)
  if (d.from !== 'me') return { tone: 'off', key: 'red.empty' }
  return all ? { tone: 'ok', key: 'red.empty' } : { tone: 'wait', key: 'red.some', args: { a: rows.length, b: partsOf(d) } }
}
export function stateOf(d: Deal, now = Date.now()): State {
  if (partsOf(d) > 1) return group(d, now)
  const kind = d.ask ? 'ask' : d.kind
  if (d.state) return { tone: END[d.state], key: `${kind}.${d.state}` }
  if (kind === 'ask' || kind === 'transfer') return { tone: 'wait', key: `${kind}.open` }
  return d.from === 'me' ? { tone: 'wait', key: `${kind}.wait` } : { tone: 'act', key: `${kind}.open` }
}
/** 可以給你看的金額（分）。別人給你的紅包拆開才知道。 */
export function seenCents(d: Deal, now = Date.now()): number | undefined {
  if (d.kind === 'transfer' || d.ask) return d.cents
  if (d.kind === 'gift') return
  return taken(d, now).find((x) => x.who === 'me')?.cents ?? (partsOf(d) === 1 && d.from === 'me' ? d.cents : undefined)
}
