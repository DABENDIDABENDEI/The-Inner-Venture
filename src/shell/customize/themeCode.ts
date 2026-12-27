// 主題碼：把全局樣式、排版、進階 CSS、日夜模式打包成一段文字，可以分享和匯入。圖片不放進去（太大）。
import { BASE_PACK, isPack, type PackId, type PackPicks } from '../packs/packs'
import type { ItemStyle } from './styleModel'
import type { DeskOptions } from './store'

export interface ThemeSnapshot {
  v: 1
  name: string
  mode: 'light' | 'dark' | 'auto'
  global: Partial<ItemStyle>
  desk: DeskOptions
  css: string
  /** 桌面的套組；舊的主題碼沒有，套用時當成玻璃。 */
  pack?: PackId
  chat?: PackId
  apps?: PackId
  icons?: boolean
  /** 舊版的套用範圍：all、home、icons。 */
  packScope?: string
}

/** 這份主題要換成哪幾套。舊的主題沒有分開記聊天，套用時聊天不動。 */
export function picksOf(s: Partial<ThemeSnapshot>): Partial<PackPicks> {
  const home = isPack(s.pack) ? s.pack : 'glass'
  const part = home !== 'glass' && (s.packScope === 'home' || s.packScope === 'icons')
  return {
    home, apps: isPack(s.apps) ? s.apps : part ? BASE_PACK : home, icons: s.icons ?? (part && s.packScope === 'icons'),
    ...(isPack(s.chat) ? { chat: s.chat } : {}),
  }
}

const PREFIX = 'BABY1:'

export function encodeTheme(s: ThemeSnapshot): string {
  const { img: _img, ...global } = s.global
  const json = JSON.stringify({ ...s, global })
  return PREFIX + btoa(String.fromCharCode(...new TextEncoder().encode(json)))
}

const rename = ({ home, ...rest }: Partial<PackPicks>) => ({ pack: home, ...rest })

export function decodeTheme(code: string): ThemeSnapshot | null {
  const raw = code.trim()
  if (!raw.startsWith(PREFIX)) return null
  try {
    const bytes = Uint8Array.from(atob(raw.slice(PREFIX.length)), (c) => c.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes)) as Partial<ThemeSnapshot>
    if (data.v !== 1 || typeof data.name !== 'string' || typeof data.css !== 'string') return null
    if (!data.global || typeof data.global !== 'object' || !data.desk || typeof data.desk !== 'object') return null
    const mode = data.mode === 'light' || data.mode === 'dark' ? data.mode : 'auto'
    return { v: 1, name: data.name.slice(0, 40), mode, global: data.global, desk: data.desk, css: data.css, ...rename(picksOf(data)) }
  } catch {
    return null
  }
}
