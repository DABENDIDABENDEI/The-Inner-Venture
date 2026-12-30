// 世界書的關鍵字：拆開、比對。寫成 /正則/旗標 的當正則，其餘不分大小寫找有沒有出現。
export type KeyLogic = 'any' | 'all' | 'none' | 'notAll'
export const KEY_LOGICS: readonly KeyLogic[] = ['any', 'all', 'none', 'notAll']

const REGEX = String.raw`\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\])+\/[a-z]*(?=\s*(?:[,，、\n]|$))`
/** 正則整段保留（裡面的逗號不拆）；英文詞中間的空格保留（New York），旁邊是中文的空格才拆。 */
const PIECE = new RegExp(String.raw`${REGEX}|(?:(?![,，、\n]|(?<=[^\x00-\x7f])\s|\s+[^\x00-\x7f]).)+`, 'gu')

export const splitKeys = (text: string): string[] => (text.match(PIECE) ?? []).map((x) => x.trim()).filter(Boolean)

const made = new Map<string, RegExp | null | undefined>()
/** 不是正則回傳 undefined，寫錯了回傳 null。g 和 y 會記住上次找到哪裡，所以拿掉。 */
function regexOf(key: string): RegExp | null | undefined {
  if (made.has(key)) return made.get(key)
  const m = /^\/(.+)\/([a-z]*)$/s.exec(key)
  let out: RegExp | null | undefined
  try { out = m ? new RegExp(m[1], m[2].replace(/[gy]/g, '')) : undefined } catch { out = null }
  made.set(key, out)
  return out
}
export const badKey = (keys: string[]): string | undefined => keys.find((key) => regexOf(key) === null)

function has(raw: string, text: string): boolean {
  const key = raw.trim()
  const regex = regexOf(key)
  return regex ? regex.test(text) : !!key && text.toLowerCase().includes(key.toLowerCase())
}

function passes(keys: string[], logic: KeyLogic, texts: string[]): boolean {
  if (!keys.length) return true
  const found = (key: string): boolean => texts.some((text) => has(key, text))
  if (logic === 'any') return keys.some(found)
  if (logic === 'none') return !keys.some(found)
  return keys.every(found) === (logic === 'all')
}

/** 前面的文字先找。次要關鍵字不必和關鍵字在同一則訊息裡。 */
export function matchKeys({ keys, secondary, logic }: { keys: string[]; secondary: string[]; logic: KeyLogic }, texts: string[]): { key?: string; ok: boolean } {
  for (const text of texts) {
    const key = keys.find((k) => has(k, text))
    if (key) return { key, ok: passes(secondary, logic, texts) }
  }
  return { ok: false }
}
