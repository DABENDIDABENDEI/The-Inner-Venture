// 這台裝置的代號，例如 iPhone-3fa91c：備份放在一起時分得出是哪一台存的。隨機產生，不含任何個人資料。
import { newId, readSetting, writeSetting } from '@/core/storage'

const KINDS: [RegExp, string][] = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux/, 'Linux']]
export function kindOf(agent: string, touches = 0): string {
  // iPad 會說自己是 Mac，但 Mac 沒有觸控螢幕。
  if (/Macintosh/.test(agent) && touches > 1) return 'iPad'
  return KINDS.find(([match]) => match.test(agent))?.[1] ?? 'Web'
}

export function deviceId(): string {
  const saved = readSetting('backup.device', '')
  if (DEVICE.test(saved)) return saved
  const id = `${kindOf(navigator.userAgent, navigator.maxTouchPoints)}-${newId().slice(0, 6)}`
  writeSetting('backup.device', id)
  return id
}
export const DEVICE = /^([A-Za-z]+)-[0-9a-f]{6}$/
export const deviceName = (id: string): string => DEVICE.exec(id)?.[1] ?? id
