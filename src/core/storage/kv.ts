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
