// 名字下面那一行：平常輪流顯示狀態、心情、心情語……，他在回覆時換成「正在輸入」。純函式。
import type { ChatContact, Mood, StatusBar, StatusKind } from '../types'
import { dayCount } from './days'

export const KINDS: StatusKind[] = ['status', 'mood', 'line', 'days', 'custom']
/** 幾秒換一次；0 是只在他更新時才換。 */
export const EVERY = [5, 10, 30, 0]

export const linesOf = (text = ''): string[] => text.split('\n').map((l) => l.trim()).filter(Boolean)
const cut = (text: string, max: number): string => [...text].slice(0, max).join('')

/** 補齊沒存過的欄位，丟掉不認得的。 */
export function tidyBar(bar?: Partial<StatusBar>): StatusBar {
  const show = bar?.show ? KINDS.filter((k) => bar.show!.includes(k)) : (['status', 'mood', 'line'] satisfies StatusKind[])
  return { show, custom: bar?.custom ?? '', typing: bar?.typing ?? '', every: EVERY.includes(bar?.every ?? -1) ? bar!.every! : 10 }
}

/** 他寫來的：第一行是心情，第二行起是心情語。只有一行時，短的當心情，長的當心情語；沒寫到的那一半留著原本的。 */
export function nextMood(old: Mood | undefined, text: string, now = Date.now()): Mood | undefined {
  const [first = '', ...rest] = linesOf(text).map((l) => l.replace(/^(?:心情[语語]?|mood)\s*[：:]\s*/i, '').replace(/^[「『"']|[」』"']$/g, '').trim()).filter(Boolean)
  if (!first) return old
  const short = rest.length > 0 || [...first].length <= 10
  return { name: short ? cut(first, 16) : old?.name ?? '', line: cut(rest.join(' ') || (short ? '' : first), 40) || (old?.line ?? ''), at: now }
}

/** 平常會輪到的每一句。選了「狀態」但什麼都還沒有時，顯示在線。 */
export function idleLines(contact: Pick<ChatContact, 'status' | 'mood' | 'since'>, bar: StatusBar, words: { online: string; days: (n: number) => string }): string[] {
  const of: Record<StatusKind, string[]> = {
    status: linesOf(contact.status), mood: linesOf(contact.mood?.name), line: linesOf(contact.mood?.line),
    days: contact.since ? [words.days(dayCount(contact.since))] : [], custom: linesOf(bar.custom),
  }
  const all = bar.show.flatMap((k) => of[k])
  return all.length || !bar.show.includes('status') ? all : [words.online]
}

/** 回覆時顯示哪一句。roll 是每次回覆抽一次的 0～1，同一次回覆不會變來變去。 */
export function typingLine(bar: StatusBar, roll: number, fallback: string): string {
  const all = linesOf(bar.typing)
  return all[Math.floor(roll * all.length)] ?? fallback
}
