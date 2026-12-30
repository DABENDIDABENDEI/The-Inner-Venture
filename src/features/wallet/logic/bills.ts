// 帳單照月份分組，每個月花了多少、收了多少。
import { currentLocale } from '@/core/i18n'
import type { Bill, BillKind } from '../types'

export interface Month { key: string; title: string; spent: number; got: number; rows: Bill[] }
/** bills 新的在前。充值和退回的錢不算收入。 */
export function byMonth(bills: Bill[]): Month[] {
  const name = new Intl.DateTimeFormat(currentLocale(), { year: 'numeric', month: 'long' })
  const months: Month[] = []
  for (const b of bills) {
    const key = `${new Date(b.at).getFullYear()}-${new Date(b.at).getMonth()}`
    let month = months.at(-1)
    if (month?.key !== key) months.push(month = { key, title: name.format(b.at), spent: 0, got: 0, rows: [] })
    month.rows.push(b)
    if (b.kind === 'back') month.spent -= b.cents
    else if (b.cents < 0) month.spent -= b.cents
    else if (!['start', 'top', 'bank'].includes(b.kind)) month.got += b.cents
  }
  return months
}
export const BILL_ICON: Record<BillKind, string> = { start: 'wallet', top: 'plus-circle', bank: 'wallet', red: 'packet', transfer: 'swap', gift: 'gift', back: 'undo', focus: 'timer', game: 'gamepad', plan: 'checklist', diary: 'diary' }
