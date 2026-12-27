// 自訂外觀的狀態：每個 App／組件自己的設定、全局預設、桌面排版選項、進階 CSS。改了就存。
import { computed, reactive, ref, watch } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { BASE_PACK, isPack, isScope, type PackId, type PackScope } from '../packs/packs'
import type { ItemKind, ItemStyle } from './styleModel'

export type Overrides = Record<string, Partial<ItemStyle>>

export interface DeskOptions { cols: 4 | 5; iconSize: number; gap: number; dock: boolean; labels: boolean }
export interface WallpaperOptions { day: string; night: string; blur: number; dim: number }

/** 舊版在這裡存過組件縮放（size），現在改成拖右下角換尺寸，讀進來時丟掉；只剩它的項目當成沒改過。 */
export function dropLegacySize(styles: Overrides): Overrides {
  for (const [k, v] of Object.entries(styles)) {
    const { size: _size, ...rest } = v as Partial<ItemStyle> & { size?: unknown }
    if (Object.keys(rest).length) styles[k] = rest
    else delete styles[k]
  }
  return styles
}

export const itemStyles = reactive<Overrides>(dropLegacySize(readSetting<Overrides>('home.styles', {})))
const { size: _legacy, ...savedGlobal } = readSetting<Partial<ItemStyle> & { size?: unknown }>('home.global', {})
export const globalStyle = reactive<Partial<ItemStyle>>(savedGlobal)
export const desk = reactive<DeskOptions>({ cols: 4, iconSize: 56, gap: 12, dock: true, labels: true, ...readSetting('home.desk', {}) })
/** 玻璃以前是預設。預設改成純色以前存的「玻璃」不算自己選的，換成新的預設，只換一次。 */
export function firstPack(saved: unknown, moved: boolean): PackId {
  return isPack(saved) && (moved || saved !== 'glass') ? saved : BASE_PACK
}
const moved = readSetting<boolean>('home.packMoved', false)
const savedPack = readSetting<unknown>('home.pack', BASE_PACK)
export const homePack = ref<PackId>(firstPack(savedPack, moved))
if (!moved) {
  writeSetting('home.packMoved', true)
  if (savedPack !== homePack.value) writeSetting('home.pack', homePack.value)
}
const savedScope = readSetting<unknown>('home.packScope', 'all')
export const packScope = ref<PackScope>(isScope(savedScope) ? savedScope : 'all')
/** 玻璃沒有自己的圖示，字又是白的，只套一部分會看不清楚，所以一律整個套。 */
const scope = computed<PackScope>(() => (homePack.value === 'glass' ? 'all' : packScope.value))
/** 桌面和組件用哪一套（只換圖示時是純色）；桌面圖示一律用 homePack。 */
export const deskPack = computed<PackId>(() => (scope.value === 'icons' ? BASE_PACK : homePack.value))
/** 桌面以外的頁面用哪一套。 */
export const appPack = computed<PackId>(() => (scope.value === 'all' ? homePack.value : BASE_PACK))
export const wallpaper = reactive<WallpaperOptions>({ day: '', night: '', blur: 0, dim: 0, ...readSetting('home.wallpaper', {}) })
export const userCss = ref<string>(readSetting('css.global', ''))
export const userCssPrev = ref<string>(readSetting('css.global.prev', ''))
export const safeMode = ref<boolean>(readSetting('css.safe', false))

watch(itemStyles, (v) => writeSetting('home.styles', v), { deep: true })
watch(globalStyle, (v) => writeSetting('home.global', v), { deep: true })
watch(homePack, (v) => writeSetting('home.pack', v))
watch(packScope, (v) => writeSetting('home.packScope', v))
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

/** 外觀回到跟隨全局；自己取的名字留著。 */
export function resetItem(key: string): void {
  const name = itemStyles[key]?.name
  if (name) itemStyles[key] = { name }
  else delete itemStyles[key]
}

/** 把這一項的樣子（不含名字、圖示、套組、圖片和 CSS）設成全局預設，並清掉其他項目同樣的欄位。 */
export function applyToAll(key: string): void {
  const own = itemStyles[key] ?? {}
  const { img: _img, src: _src, fit: _fit, imgOp: _op, css: _css, name: _name, art: _art, pack: _pack, ...shared } = own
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
