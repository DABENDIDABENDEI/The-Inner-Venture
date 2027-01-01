// 備份檔裡的設定，和檔名、大小這些小工具。純函式，方便測試。內容（聊天、角色卡、圖片……）在 content.ts。
/** 第 1 版是只有設定的 JSON；第 2 版是 zip，內容也在裡面（見 docs/backup.md）。 */
export const BACKUP_FORMAT = 2
/** 這些是這台裝置自己的狀態，不放進備份，也不會被還原蓋掉。music.login（網易雲的登入）、backup.github（GitHub 令牌）和 voice.keys（語音服務的密鑰）等於帳號的鑰匙；lock.code（鎖屏密碼）只管這台。 */
export const LOCAL_ONLY = ['backup.last', 'api.log', 'app.errors', 'pomodoro.timer', 'pomodoro.rounds', 'calendar.reminded', 'music.login', 'music.device', 'music.at', 'backup.auto', 'backup.marks', 'backup.github', 'backup.device', 'backup.seen', 'voice.keys', 'lock.code', 'lock.tries', 'lock.reset', 'notify.system']

export type Settings = Record<string, unknown>
/** 每組 API 配置的密鑰，用配置的 id 找。 */
export type Secrets = Record<string, string>
type Profiles = { id: string; apiKey?: string }[]
const profilesIn = (settings: Settings): Profiles => (Array.isArray(settings['api.profiles']) ? settings['api.profiles'] as Profiles : [])

/** 設定和密鑰一律分開放：設定那份永遠沒有密鑰。 */
export function splitSettings(all: Settings): { settings: Settings; secrets: Secrets } {
  const settings = { ...all }
  for (const k of LOCAL_ONLY) delete settings[k]
  if ('api.profiles' in all) settings['api.profiles'] = profilesIn(all).map((p) => ({ ...p, apiKey: '' }))
  return { settings, secrets: Object.fromEntries(profilesIn(all).filter((p) => p.apiKey).map((p) => [p.id, p.apiKey!])) }
}

export class BackupError extends Error {
  constructor(public code: 'invalid' | 'newer' | 'broken') { super(code) }
}

export interface OldBackup { createdAt: number; secrets: boolean; settings: Settings }
/** 第 1 版的備份檔：只有設定的 JSON。 */
export function parseOldBackup(text: string): OldBackup {
  let data: Partial<OldBackup & { app: string; format: number }>
  try { data = JSON.parse(text) as typeof data } catch { throw new BackupError('invalid') }
  if (data?.app !== 'baby' || typeof data.settings !== 'object' || !data.settings || typeof data.format !== 'number') throw new BackupError('invalid')
  return { createdAt: Number(data.createdAt) || 0, secrets: !!data.secrets, settings: data.settings }
}

/**
 * 還原時真正要寫進去的設定：備份的內容，加上這台裝置自己的狀態。
 * 備份沒含密鑰時，同一組配置（id 一樣）沿用這台裝置原本的密鑰，免得還原完 API 就不能用。
 */
export function restoreSettings(current: Settings, saved: Settings, secrets: Secrets = {}): Settings {
  const out = { ...saved }
  for (const k of LOCAL_ONLY) if (k in current) out[k] = current[k]
  if ('api.profiles' in out) {
    out['api.profiles'] = profilesIn(out).map((p) => ({ ...p, apiKey: p.apiKey || secrets[p.id] || (profilesIn(current).find((m) => m.id === p.id)?.apiKey ?? '') }))
  }
  return out
}

export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `baby-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.zip`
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
