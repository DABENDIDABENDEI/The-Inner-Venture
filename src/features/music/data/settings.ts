// 音樂的設定和網易雲登入。登入資訊只留在這台裝置（備份會跳過 music.login）。
import { computed, ref } from 'vue'
import { newId, readSetting, writeSetting } from '@/core/storage'
import type { Login, MusicSettings } from '../types'
import { SITE_SERVER } from './siteServer'

const DEFAULTS: MusicSettings = { source: SITE_SERVER ? 'server' : 'public', server: SITE_SERVER, quality: 'high' }
const stored = readSetting<Partial<MusicSettings>>('music.settings', {})
const saved = ref<MusicSettings>({ ...DEFAULTS, ...stored, server: stored.server || SITE_SERVER })
const account = ref<Login | null>(readSetting<Login | null>('music.login', null))

export const settings = computed<MusicSettings>({
  get: () => saved.value,
  set: (next) => {
    saved.value = next
    writeSetting('music.settings', next)
  },
})
export const login = computed<Login | null>({
  get: () => account.value,
  set: (next) => {
    account.value = next
    writeSetting('music.login', next)
  },
})
/** 有填自己的伺服器才能登入。 */
export const usesServer = computed(() => saved.value.source === 'server' && !!saved.value.server)

/** 貼上來的網址：補上 https，去掉後面的斜線。不是網址時回傳空字串。 */
export function cleanServer(pasted: string): string {
  const text = pasted.trim()
  if (!text) return ''
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(text)
  try {
    const url = new URL(/^https?:\/\//.test(text) ? text : `${local ? 'http' : 'https'}://${text}`)
    return url.hostname.includes('.') || url.hostname === 'localhost' ? url.origin + url.pathname.replace(/\/+$/, '') : ''
  } catch { return '' }
}

/** 貼錯的時候說得出貼到哪裡去了：Cloudflare 後台的網址不是伺服器的網址。 */
export const isDashboard = (pasted: string): boolean => /dash\.cloudflare\.com/i.test(pasted)

/** 登入時網易雲會認「哪一台電腦」，每次都用同一個編號才不會被當成一直換裝置。 */
export function deviceId(): string {
  const id = readSetting('music.device', '') || newId().toUpperCase()
  writeSetting('music.device', id)
  return id
}
/** 網易雲發給每台裝置的標識。沒有這個時容易被當成有風險；固定用同一個，由裝置編號算出來。 */
export const deviceMark = (): string => `00O${(deviceId() + deviceId().slice(0, 6)).toLowerCase()}`
