import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, buildBackup, groupSizes, parseBackup, restoreSettings } from '../backup/backupFile'

const settings = {
  'home.layout': { v: 3 }, theme: 'dark', 'backup.last': 1,
  'api.profiles': [{ id: 'a', name: 'A', apiKey: 'sk-secret' }], 'api.active': 'a',
}

describe('備份檔', () => {
  it('預設不含密鑰，也不帶這台裝置自己的狀態', () => {
    const b = buildBackup(settings, false, 5)
    expect(b).toMatchObject({ app: 'baby', format: 1, createdAt: 5, secrets: false })
    expect(b.settings['api.profiles']).toEqual([{ id: 'a', name: 'A', apiKey: '' }])
    expect(b.settings).not.toHaveProperty('backup.last')
    expect(JSON.stringify(b)).not.toContain('sk-secret')
    expect(buildBackup(settings, true).settings['api.profiles']).toEqual(settings['api.profiles'])
  })
  it('讀回來；不是備份檔或比較新的版本會說清楚', () => {
    const b = buildBackup(settings, true, 5)
    expect(parseBackup(JSON.stringify(b))).toEqual(b)
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup(JSON.stringify({ app: 'other', format: 1, settings: {} }))).toThrow('invalid')
    expect(() => parseBackup(JSON.stringify({ ...b, format: 99 }))).toThrow('newer')
  })
  it('還原沒含密鑰的備份時，同一組配置沿用原本的密鑰', () => {
    const backup = buildBackup({ ...settings, 'api.profiles': [{ id: 'a', apiKey: 'x' }, { id: 'b', apiKey: 'y' }] }, false)
    const out = restoreSettings({ 'api.profiles': [{ id: 'a', apiKey: 'mine' }], 'backup.last': 9, theme: 'light' }, backup)
    expect(out['api.profiles']).toEqual([{ id: 'a', apiKey: 'mine' }, { id: 'b', apiKey: '' }])
    expect(out['backup.last']).toBe(9)
    expect(out.theme).toBe('dark')
  })
  it('檔名有日期時間；儲存空間依用途分組', () => {
    expect(backupFileName(new Date(2026, 11, 5, 9, 7))).toBe('baby-backup-20261205-0907.json')
    expect(groupSizes({ 'home.layout': 10, 'home.styles': 5, theme: 1, 'api.profiles': 3, 'features.enabled': 2, 'lock.enabled': 1 }))
      .toEqual({ layout: 10, beautify: 6, api: 3, features: 2, other: 1 })
  })
})
