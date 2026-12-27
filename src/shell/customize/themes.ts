// 使用者存下來的主題：把目前的樣子存起來、套用、用主題碼匯入。
import { ref, watch } from 'vue'
import { setThemeMode, themeMode } from '@/core/theme'
import { readSetting, writeSetting } from '@/core/storage'
import { desk, globalStyle, picks, saveUserCss, userCss } from './store'
import { known } from '../packs/mine'
import { PACK_PLACES } from '../packs/packs'
import { picksOf, type ThemeSnapshot } from './themeCode'

export const savedThemes = ref<ThemeSnapshot[]>(readSetting<ThemeSnapshot[]>('themes.saved', []))
watch(savedThemes, (v) => writeSetting('themes.saved', v), { deep: true })

export function snapshotNow(name: string): ThemeSnapshot {
  const { home, ...rest } = picks
  return { v: 1, name, mode: themeMode.value, global: { ...globalStyle }, desk: { ...desk }, css: userCss.value, pack: home, ...rest }
}

export function saveCurrentAsTheme(name: string): void {
  savedThemes.value = [...savedThemes.value, snapshotNow(name)]
}

export function applyTheme(t: ThemeSnapshot): void {
  setThemeMode(t.mode)
  Object.assign(picks, picksOf(t))
  // 用到的自製美化包已經刪掉，或是別人的，就用純色。
  for (const place of PACK_PLACES) picks[place] = known(picks[place])
  for (const k of Object.keys(globalStyle)) delete globalStyle[k as keyof typeof globalStyle]
  Object.assign(globalStyle, t.global)
  Object.assign(desk, t.desk)
  saveUserCss(t.css)
}

export function removeTheme(index: number): void {
  savedThemes.value = savedThemes.value.filter((_, i) => i !== index)
}
