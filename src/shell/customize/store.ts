// 自訂外觀的狀態：每個 App／組件自己的設定、全局預設、桌面排版選項、進階 CSS。改了就存。
import { computed, reactive, ref, watch } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { resolvedTheme } from '@/core/theme'
import { hasIcons, known, photoIn } from '../packs/mine'
import { BASE_PACK, readPicks, type PackId, type PackPicks, type PackPlace } from '../packs/packs'
import type { ItemKind, ItemStyle } from './styleModel'

export type Overrides = Record<string, Partial<ItemStyle>>

export interface DeskOptions { cols: 4 | 5; iconSize: number; gap: number; dock: boolean; labels: boolean }
/**
 * chat、apps：桌布照片要不要也放在聊天、其他 App 後面。桌面和鎖屏一定有。
 * 放了照片時桌面的樣子：veil 是照片上蓋多濃的套組底色，card 是組件和 Dock 多透明，cardBlur 是它們後面糊多少。
 */
export interface WallpaperOptions { day: string; night: string; blur: number; dim: number; chat: boolean; apps: boolean; veil: number; card: number; cardBlur: number }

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
/** 桌面、聊天、其他 App 各用哪一套。 */
export const picks = reactive<PackPicks>(readPicks(readSetting('home.packs', null), { pack: readSetting('home.pack', null), scope: readSetting('home.packScope', null) }))
/** 桌面和組件用哪一套（只換圖示時是純色）；桌面圖示一律用 picks.home。 */
export const deskPack = computed<PackId>(() => (picks.icons && hasIcons(picks.home) ? BASE_PACK : known(picks.home)))
export const packAt = (place: PackPlace): PackId => (place === 'home' ? deskPack.value : known(picks[place]))
export const wallpaper = reactive<WallpaperOptions>({ day: '', night: '', blur: 0, dim: 0, chat: false, apps: true, veil: 25, card: 35, cardBlur: 0, ...readSetting('home.wallpaper', {}) })
/** 這個地方現在的桌布照片：美化包自己帶的優先，沒有才用「桌布」裡選的。要不要顯示另外看 wallpaper.chat、apps。 */
export function photoAt(place: PackPlace): string {
  const dark = resolvedTheme.value === 'dark'
  return photoIn(packAt(place), dark) || (dark ? wallpaper.night : wallpaper.day)
}
/** 桌面放了照片時，組件和 Dock 要用的變數；沒放照片就照套組原本的樣子。 */
export const seeThrough = computed<Record<string, string> | undefined>(() => (photoAt('home')
  ? { '--card-show': `${100 - wallpaper.card}%`, '--card-blur': wallpaper.cardBlur ? `blur(${wallpaper.cardBlur}px)` : 'none' }
  : undefined))
export const showsPhoto = (place: PackPlace): boolean => place === 'home' || wallpaper[place]
export const userCss = ref<string>(readSetting('css.global', ''))
export const userCssPrev = ref<string>(readSetting('css.global.prev', ''))
export const safeMode = ref<boolean>(readSetting('css.safe', false))

watch(itemStyles, (v) => writeSetting('home.styles', v), { deep: true })
watch(globalStyle, (v) => writeSetting('home.global', v), { deep: true })
watch(picks, (v) => writeSetting('home.packs', v), { deep: true })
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
