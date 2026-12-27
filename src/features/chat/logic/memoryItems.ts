import type { MemoryItem } from '@/core/prompt'
import { newId } from '@/core/storage'

export function lines(text: string): string[] {
  return text.split('\n').map(line => line.trim()).filter(Boolean)
}

export function fromText(text: string, previous: MemoryItem[], by?: MemoryItem['by']): MemoryItem[] {
  const at = Date.now()
  const available = [...previous]
  return lines(text).map(value => {
    const index = available.findIndex(item => item.text === value)
    if (index !== -1) return available.splice(index, 1)[0]!
    return { id: newId(), text: value, ...(by && { by, at }) }
  })
}

export function suggested(text: string, current: MemoryItem[]): MemoryItem[] {
  const known = new Set(current.map(item => item.text))
  const unique = [...new Set(lines(text))].filter(line => !known.has(line))
  return fromText(unique.join('\n'), [], 'him')
}

export function duplicates(items: MemoryItem[]): MemoryItem[] {
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.text)) return items.filter(other => other.text === item.text)
    seen.add(item.text)
  }
  return []
}
