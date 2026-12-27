export interface MemoryItem {
  id: string
  text: string
  by?: 'me' | 'him' | 'merged'
  at?: number
  category?: string
  keywords?: string[]
  sources?: MemoryItem[]
}

/** 未設定關鍵詞的舊記憶沿用原本行為。只比對實際對話，不讓記憶互相觸發。 */
export function memoryText(contact: { memory?: string; memoryItems?: MemoryItem[] }, messages: { text: string }[]): string {
  if (!contact.memoryItems) return contact.memory?.trim() ?? ''
  const recent = messages.slice(-6).map(m => m.text.toLowerCase())
  return contact.memoryItems.filter(item => !item.keywords?.length ||
    item.keywords.some(key => recent.some(line => line.includes(key.toLowerCase()))))
    .map(item => item.text).join('\n')
}
