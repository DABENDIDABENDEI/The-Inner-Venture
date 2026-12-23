import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, groupSizes, parseOldBackup, restoreSettings, splitSettings } from '../backup/backupFile'

const settings = {
  'home.layout': { v: 3 }, theme: 'dark', 'backup.last': 1,
  'api.profiles': [{ id: 'a', name: 'A', apiKey: 'sk-secret' }], 'api.active': 'a',
}

describe('備份檔', () => {
  it('設定那份永遠沒有密鑰，也不帶這台裝置自己的狀態', () => {
    const out = splitSettings(settings)
    expect(out.settings['api.profiles']).toEqual([{ id: 'a', name: 'A', apiKey: '' }])
    expect(out.settings).not.toHaveProperty('backup.last')
    expect(JSON.stringify(out.settings)).not.toContain('sk-secret')
    expect(out.secrets).toEqual({ a: 'sk-secret' })
    expect(splitSettings({ theme: 'dark' })).toEqual({ settings: { theme: 'dark' }, secrets: {} })
  })
  it('第 1 版的備份檔還讀得懂；不是備份檔會說清楚', () => {
    const old = { app: 'baby', format: 1, createdAt: 5, secrets: true, settings }
    expect(parseOldBackup(JSON.stringify(old))).toEqual({ createdAt: 5, secrets: true, settings })
    expect(() => parseOldBackup('not json')).toThrow(BackupError)
    expect(() => parseOldBackup(JSON.stringify({ ...old, app: 'other' }))).toThrow('invalid')
  })
  it('還原時：備份有密鑰就用備份的，沒有就沿用同一組配置原本的', () => {
    const saved = splitSettings({ ...settings, 'api.profiles': [{ id: 'a', apiKey: 'x' }, { id: 'b', apiKey: 'y' }] })
    const now = { 'api.profiles': [{ id: 'a', apiKey: 'mine' }], 'backup.last': 9, theme: 'light' }
    const out = restoreSettings(now, saved.settings)
    expect(out['api.profiles']).toEqual([{ id: 'a', apiKey: 'mine' }, { id: 'b', apiKey: '' }])
    expect(out['backup.last']).toBe(9)
    expect(out.theme).toBe('dark')
    expect(restoreSettings(now, saved.settings, saved.secrets)['api.profiles']).toEqual([{ id: 'a', apiKey: 'x' }, { id: 'b', apiKey: 'y' }])
  })
  it('檔名有日期時間；儲存空間依用途分組', () => {
    expect(backupFileName(new Date(2026, 11, 5, 9, 7))).toBe('baby-backup-20261205-0907.zip')
    expect(groupSizes({ 'home.layout': 10, 'home.styles': 5, theme: 1, 'api.profiles': 3, 'features.enabled': 2, 'lock.enabled': 1 }))
      .toEqual({ layout: 10, beautify: 6, api: 3, features: 2, other: 1 })
  })
})
