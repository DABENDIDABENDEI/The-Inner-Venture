// 設定用的 key-value 表。目前存在 localStorage，階段 2 換成 IndexedDB 的 settings 表。
const PREFIX = 'baby:'

export function readSetting<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeSetting<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (err) {
    console.warn('[storage] write failed', key, err)
  }
}

const ownKeys = (): string[] => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))

/** 這台裝置上所有 baby機 的設定（備份用）。讀不懂的值原樣當字串。 */
export function allSettings(): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of ownKeys()) {
    const raw = localStorage.getItem(k) ?? ''
    try { out[k.slice(PREFIX.length)] = JSON.parse(raw) } catch { out[k.slice(PREFIX.length)] = raw }
  }
  return out
}

/** 每個設定佔多少位元組（localStorage 一個字算 2 位元組）。 */
export function settingSizes(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const k of ownKeys()) out[k.slice(PREFIX.length)] = ((localStorage.getItem(k) ?? '').length + k.length) * 2
  return out
}

/** 清掉所有 baby機 的設定，不動同網域其他網站的東西。 */
export function clearAllSettings(): void {
  for (const k of ownKeys()) localStorage.removeItem(k)
}

/** 換成另一整份設定（還原備份）：先清空再寫入。 */
export function replaceAllSettings(data: Record<string, unknown>): void {
  clearAllSettings()
  for (const [k, v] of Object.entries(data)) writeSetting(k, v)
}
