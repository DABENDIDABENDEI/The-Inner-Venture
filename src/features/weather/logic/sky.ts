// 世界氣象組織的天氣代碼（WMO 4677）換成天氣種類和圖示。
import type { IconName } from '@/ui'
import type { Sky } from '../types'

const CODES: Record<number, Sky> = {
  0: 'clear', 1: 'clear', 2: 'partly', 3: 'overcast', 45: 'fog', 48: 'fog',
  51: 'drizzle', 53: 'drizzle', 55: 'drizzle', 56: 'freezing', 57: 'freezing',
  61: 'lightRain', 63: 'rain', 65: 'heavyRain', 66: 'freezing', 67: 'freezing',
  71: 'lightSnow', 73: 'snow', 75: 'heavySnow', 77: 'lightSnow',
  80: 'shower', 81: 'shower', 82: 'heavyRain', 85: 'lightSnow', 86: 'heavySnow',
  95: 'thunder', 96: 'hail', 99: 'hail',
}
export const skyOf = (code: number): Sky => CODES[code] ?? 'overcast'

const ICONS: Record<Sky, IconName> = {
  clear: 'sun', partly: 'cloud-sun', overcast: 'cloud', fog: 'fog', drizzle: 'rain', freezing: 'rain', lightRain: 'rain',
  rain: 'rain', heavyRain: 'rain', shower: 'rain', lightSnow: 'snow', snow: 'snow', heavySnow: 'snow', thunder: 'thunder', hail: 'thunder',
}
/** 晚上的晴天是月亮。 */
export function skyIcon(sky: Sky, day = true): IconName {
  if (day) return ICONS[sky]
  if (sky === 'clear') return 'moon'
  return sky === 'partly' ? 'cloud-moon' : ICONS[sky]
}
