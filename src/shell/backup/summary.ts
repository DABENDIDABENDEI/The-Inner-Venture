// 把每張表的數量整理成使用者看得懂的一列一列：對話 3 段・120 則、角色卡 5 項……
import { joined } from '@/core/i18n'
import { installed, type TableDef } from '@/core/feature'
import type { IconName } from '@/ui'
import { baseName, type Counts } from './content'

export interface Item { id: string; name: string; icon: IconName; amount: string }
type Translate = (key: string, values?: Record<string, unknown>) => string
export const OTHER = 'other'
/** 外殼自己存的表，不屬於哪個功能。 */
const SHELL_TABLES: Record<string, { name: string; icon: IconName }> = { my_packs: { name: 'shell.backup.packs', icon: 'palette' } }

/** 這張表屬於哪個功能。 */
export const itemOf = (key: string): string => installed.value.find((f) => f.tables?.some((x) => x.name === baseName(key)))?.id ?? (baseName(key) in SHELL_TABLES ? baseName(key) : OTHER)

function amountOf(tables: TableDef[], sums: Map<string, number>, t: Translate): string {
  const named = tables.filter((x) => x.count && sums.has(x.name))
  if (named.length) return joined(named.map((x) => t(x.count!, { n: sums.get(x.name) })))
  return t('shell.backup.items', { n: [...sums.values()].reduce((a, b) => a + b, 0) })
}

export function summarize(counts: Counts, t: Translate): Item[] {
  const groups = new Map<string, Map<string, number>>()
  for (const [key, n] of Object.entries(counts)) {
    const id = itemOf(key)
    const sums = groups.get(id) ?? groups.set(id, new Map()).get(id)!
    sums.set(baseName(key), (sums.get(baseName(key)) ?? 0) + n)
  }
  const items = installed.value.filter((f) => groups.has(f.id)).map((f) => ({ id: f.id, name: t(f.name), icon: f.icon as IconName, amount: amountOf(f.tables ?? [], groups.get(f.id)!, t) }))
  for (const [id, x] of Object.entries(SHELL_TABLES)) if (groups.has(id)) items.push({ id, name: t(x.name), icon: x.icon, amount: amountOf([], groups.get(id)!, t) })
  const rest = groups.get(OTHER)
  return rest ? [...items, { id: OTHER, name: t('shell.backup.other'), icon: 'archive', amount: amountOf([], rest, t) }] : items
}
