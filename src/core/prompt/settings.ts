import { KEY_LOGICS } from './keys'
import type { EntrySettings } from './types'

function number(value: unknown, fallback: number, min = 0, max = 9999): number {
  if (value === '' || value == null || !Number.isFinite(Number(value))) return fallback
  return Math.min(max, Math.max(min, Math.trunc(Number(value))))
}

// 舊資料在讀取時取得預設值，不需全庫重寫。
export function entrySettings(input: Partial<EntrySettings> = {}): EntrySettings {
  const { role, position, logic, secondary } = input
  return {
    secondary: Array.isArray(secondary) ? secondary.filter((k) => typeof k === 'string' && k.trim()) : [],
    logic: logic && KEY_LOGICS.includes(logic) ? logic : 'any',
    position: position && ['beforeCard', 'afterCard', 'beforeChat', 'depth'].includes(position) ? position : 'prompt',
    role: role === 'assistant' || role === 'user' ? role : 'system',
    depth: number(input.depth, 4),
    scanDepth: number(input.scanDepth, 10, 1),
    priority: number(input.priority, 100),
    probability: number(input.probability, 100, 0, 100),
    recursive: input.recursive === true,
    cooldown: number(input.cooldown, 0),
    duration: number(input.duration, 0),
  }
}
