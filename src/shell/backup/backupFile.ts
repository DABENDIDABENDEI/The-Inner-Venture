// 備份檔：目前只有設定（localStorage），等功能的資料表接上 IndexedDB 後再加進來（見 docs/backup.md）。
// 純函式，方便測試。
export const BACKUP_FORMAT = 1
/** 這些是這台裝置自己的狀態，不放進備份，也不會被還原蓋掉。 */
export const LOCAL_ONLY = ['backup.last']

export interface BackupFile {
  app: 'baby'
  format: number
  createdAt: number
  /** 有沒有包含 API 密鑰 */
  secrets: boolean
  settings: Record<string, unknown>
}

type Profiles = { id: string; apiKey?: string }[]

/** 不含密鑰時把每組 API 配置的密鑰清空（配置本身留著）。 */
export function buildBackup(settings: Record<string, unknown>, secrets: boolean, now = Date.now()): BackupFile {
  const out = { ...settings }
  for (const k of LOCAL_ONLY) delete out[k]
  if (!secrets && Array.isArray(out['api.profiles'])) out['api.profiles'] = (out['api.profiles'] as Profiles).map((p) => ({ ...p, apiKey: '' }))
  return { app: 'baby', format: BACKUP_FORMAT, createdAt: now, secrets, settings: out }
}

export class BackupError extends Error {
  constructor(public code: 'invalid' | 'newer') { super(code) }
}

export function parseBackup(text: string): BackupFile {
  let data: Partial<BackupFile>
  try { data = JSON.parse(text) as Partial<BackupFile> } catch { throw new BackupError('invalid') }
  if (data?.app !== 'baby' || typeof data.settings !== 'object' || !data.settings || typeof data.format !== 'number') throw new BackupError('invalid')
  if (data.format > BACKUP_FORMAT) throw new BackupError('newer')
  return { app: 'baby', format: data.format, createdAt: Number(data.createdAt) || 0, secrets: !!data.secrets, settings: data.settings }
}

/**
 * 還原時真正要寫進去的設定：備份的內容，加上這台裝置自己的狀態。
 * 備份沒含密鑰時，同一組配置（id 一樣）沿用這台裝置原本的密鑰，免得還原完 API 就不能用。
 */
export function restoreSettings(current: Record<string, unknown>, backup: BackupFile): Record<string, unknown> {
  const out = { ...backup.settings }
  for (const k of LOCAL_ONLY) if (k in current) out[k] = current[k]
  const mine = Array.isArray(current['api.profiles']) ? (current['api.profiles'] as Profiles) : []
  if (Array.isArray(out['api.profiles'])) {
    out['api.profiles'] = (out['api.profiles'] as Profiles).map((p) => (p.apiKey ? p : { ...p, apiKey: mine.find((m) => m.id === p.id)?.apiKey ?? '' }))
  }
  return out
}

export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `baby-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`
}

/** 設定依用途分組，儲存空間頁顯示明細用。 */
export type SizeGroup = 'layout' | 'beautify' | 'api' | 'features' | 'other'
export function sizeGroup(key: string): SizeGroup {
  if (key === 'home.layout' || key === 'home.wide' || key === 'home.desk') return 'layout'
  if (key.startsWith('api.')) return 'api'
  if (key.startsWith('features.')) return 'features'
  if (/^(home\.(styles|global|wallpaper|pack)|css\.|theme|themes\.|glass)/.test(key)) return 'beautify'
  return 'other'
}

export function groupSizes(sizes: Record<string, number>): Record<SizeGroup, number> {
  const out: Record<SizeGroup, number> = { layout: 0, beautify: 0, api: 0, features: 0, other: 0 }
  for (const [k, n] of Object.entries(sizes)) out[sizeGroup(k)] += n
  return out
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(1)} GB`
}
