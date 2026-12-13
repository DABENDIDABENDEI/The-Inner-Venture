// 自訂外觀的狀態：每個 App／組件自己的設定、全局預設、桌面排版選項、進階 CSS。改了就存。
import { reactive, ref, watch } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import type { ItemKind, ItemStyle } from './styleModel'

export type Overrides = Record<string, Partial<ItemStyle>>

export interface DeskOptions { cols: 4 | 5; iconSize: number; gap: number; dock: boolean; labels: boolean }
export interface WallpaperOptions { day: string; night: string; blur: number; dim: number }

export const itemStyles = reactive<Overrides>(readSetting<Overrides>('home.styles', {}))
export const globalStyle = reactive<Partial<ItemStyle>>(readSetting<Partial<ItemStyle>>('home.global', {}))
export const desk = reactive<DeskOptions>({ cols: 4, iconSize: 56, gap: 12, dock: true, labels: true, ...readSetting('home.desk', {}) })
export const wallpaper = reactive<WallpaperOptions>({ day: '', night: '', blur: 0, dim: 0, ...readSetting('home.wallpaper', {}) })
export const userCss = ref<string>(readSetting('css.global', ''))
export const userCssPrev = ref<string>(readSetting('css.global.prev', ''))
export const safeMode = ref<boolean>(readSetting('css.safe', false))

watch(itemStyles, (v) => writeSetting('home.styles', v), { deep: true })
watch(globalStyle, (v) => writeSetting('home.global', v), { deep: true })
watch(desk, (v) => writeSetting('home.desk', v), { deep: true })
watch(wallpaper, (v) => writeSetting('home.wallpaper', v), { deep: true })
watch(safeMode, (v) => writeSetting('css.safe', v))

export const kindOf = (key: string): ItemKind => (key.startsWith('widget:') ? 'widget' : 'app')

/** 一個項目實際要用的設定：全局預設上面再疊它自己的。 */
export function ownStyle(key: string): Partial<ItemStyle> {
  return { ...globalStyle, ...(itemStyles[key] ?? {}) }
}

export function setItemStyle(key: string, patch: Partial<ItemStyle>): void {
  itemStyles[key] = { ...(itemStyles[key] ?? {}), ...patch }
}

export function resetItem(key: string): void {
  delete itemStyles[key]
}

/** 把這一項的樣子（不含圖片和 CSS）設成全局預設，並清掉其他項目同樣的欄位。 */
export function applyToAll(key: string): void {
  const own = itemStyles[key] ?? {}
  const { img: _img, src: _src, fit: _fit, imgOp: _op, css: _css, ...shared } = own
  Object.assign(globalStyle, shared)
  for (const k of Object.keys(itemStyles)) {
    const rest: Partial<ItemStyle> = { ...itemStyles[k] }
    for (const f of Object.keys(shared) as (keyof ItemStyle)[]) delete rest[f]
    if (Object.keys(rest).length) itemStyles[k] = rest
    else delete itemStyles[k]
  }
}

export function saveUserCss(css: string): void {
  if (css === userCss.value) return
  userCssPrev.value = userCss.value
  userCss.value = css
  writeSetting('css.global.prev', userCssPrev.value)
  writeSetting('css.global', css)
}

export function restoreUserCss(): void {
  saveUserCss(userCssPrev.value)
}
