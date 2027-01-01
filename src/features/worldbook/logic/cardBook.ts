// SillyTavern 角色卡內嵌的 character_book 和這裡的條目互轉。
// 對方有、這裡沒有的（群組、延遲）不帶入；數字格式不對時用預設值。
import { entrySettings, type EntrySettings, type KeyLogic, type Position, type Role } from '@/core/prompt'
import type { WorldBook, WorldEntry } from '../types'

export interface StEntry {
  keys?: string[]; secondary_keys?: string[]; selective?: boolean; content?: string; comment?: string; name?: string; enabled?: boolean; constant?: boolean
  insertion_order?: number; position?: string | number
  extensions?: {
    selectiveLogic?: number; position?: number; depth?: number; role?: number | null; probability?: number; useProbability?: boolean
    scan_depth?: number | null; exclude_recursion?: boolean; sticky?: number | null; cooldown?: number | null
  }
}
export interface StBook { name?: string; description?: string; scan_depth?: number; recursive_scanning?: boolean; entries?: StEntry[] | Record<string, StEntry> }

/** 對方用 0–3 表示。 */
const LOGICS: KeyLogic[] = ['any', 'notAll', 'none', 'all']
const ROLES: Role[] = ['system', 'user', 'assistant']

function positionOf(e: StEntry): Position {
  const raw = e.extensions?.position ?? e.position
  if (raw === 4 || raw === 'at_depth') return 'depth'
  if (raw === 1 || raw === 'after_char') return 'afterCard'
  // 作者筆記、對話範例前後這裡沒有對應的位置，放在聊天記錄之前最接近。
  if (typeof raw === 'number' && raw >= 2) return 'beforeChat'
  return 'beforeCard'
}

/** 有的工具把關鍵字寫成一整串，用逗號隔開。 */
const keysOf = (list: unknown): string[] => (Array.isArray(list) ? list : typeof list === 'string' ? list.split(/[,，]/) : []).map((k) => String(k ?? '').trim()).filter(Boolean)
const order = (e: StEntry): number => { const n = Number(e.insertion_order ?? 100); return Number.isFinite(n) ? n : 100 }

/** 對方的順序數字越小越前面，這裡是照清單順序，所以先排好。 */
export function fromCardBook(book: StBook): Omit<WorldEntry, 'id'>[] {
  const list = (Array.isArray(book.entries) ? book.entries : Object.values(book.entries ?? {})).filter((e) => !!e && typeof e === 'object')
  return list.map((e, i) => ({ e, i }))
    .sort((a, b) => order(a.e) - order(b.e) || a.i - b.i)
    .map(({ e }) => {
      const x = e.extensions ?? {}
      const keys = keysOf(e.keys)
      const settings: EntrySettings = entrySettings({
        secondary: e.selective ? keysOf(e.secondary_keys) : [], logic: LOGICS[x.selectiveLogic ?? 0],
        position: positionOf(e), role: ROLES[x.role ?? 0], depth: x.depth, scanDepth: x.scan_depth ?? book.scan_depth,
        probability: x.useProbability === false ? 100 : x.probability, recursive: !!book.recursive_scanning && !x.exclude_recursion,
        duration: x.sticky ?? 0, cooldown: x.cooldown ?? 0,
      })
      return { title: String(e.comment || e.name || keys[0] || ''), keys, content: String(e.content ?? ''), on: e.enabled !== false, always: !!e.constant, ...settings }
    })
}

const POSITIONS: Record<Position, number> = { beforeCard: 0, afterCard: 1, prompt: 0, beforeChat: 2, depth: 4 }

function toEntry(entry: WorldEntry, i: number): StEntry & { id: number } {
  const s = entrySettings(entry)
  return {
    id: i, keys: [...entry.keys], secondary_keys: s.secondary, selective: !!s.secondary.length, content: entry.content, comment: entry.title, name: entry.title, enabled: entry.on, constant: entry.always,
    insertion_order: (i + 1) * 10, position: s.position === 'afterCard' ? 'after_char' : 'before_char',
    extensions: {
      selectiveLogic: LOGICS.indexOf(s.logic), position: POSITIONS[s.position], depth: s.depth, role: ROLES.indexOf(s.role), probability: s.probability, useProbability: true,
      scan_depth: s.scanDepth, exclude_recursion: !s.recursive, sticky: s.duration, cooldown: s.cooldown,
    },
  }
}

/** 好幾本合成一本。關掉的書也帶上，但裡面的條目標成停用。 */
export function toCardBook(books: WorldBook[]): StBook | undefined {
  const entries = books.flatMap((b) => b.entries.map((e) => ({ ...e, on: e.on && b.on })))
  if (!entries.length) return
  const sorted = entries.map((e, i) => ({ e, i })).sort((a, b) => entrySettings(b.e).priority - entrySettings(a.e).priority || a.i - b.i)
  return { name: books.map((b) => b.name).join('、'), description: books[0].note, recursive_scanning: entries.some((e) => e.recursive), entries: sorted.map(({ e }, i) => toEntry(e, i)) }
}
