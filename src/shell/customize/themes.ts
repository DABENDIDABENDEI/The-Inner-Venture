// 使用者存下來的主題：把目前的樣子存起來、套用、用主題碼匯入。
import { ref, watch } from 'vue'
import { setThemeMode, themeMode } from '@/core/theme'
import { readSetting, writeSetting } from '@/core/storage'
import { desk, globalStyle, homePack, packScope, saveUserCss, userCss } from './store'
import type { ThemeSnapshot } from './themeCode'

export const savedThemes = ref<ThemeSnapshot[]>(readSetting<ThemeSnapshot[]>('themes.saved', []))
watch(savedThemes, (v) => writeSetting('themes.saved', v), { deep: true })

export function snapshotNow(name: string): ThemeSnapshot {
  return { v: 1, name, mode: themeMode.value, global: { ...globalStyle }, desk: { ...desk }, css: userCss.value, pack: homePack.value, packScope: packScope.value }
}

export function saveCurrentAsTheme(name: string): void {
  savedThemes.value = [...savedThemes.value, snapshotNow(name)]
}

export function applyTheme(t: ThemeSnapshot): void {
  setThemeMode(t.mode)
  // 沒記套組的是很早以前存的，那時候只有玻璃。
  homePack.value = t.pack ?? 'glass'
  packScope.value = t.packScope ?? 'all'
  for (const k of Object.keys(globalStyle)) delete globalStyle[k as keyof typeof globalStyle]
  Object.assign(globalStyle, t.global)
  Object.assign(desk, t.desk)
  saveUserCss(t.css)
}

export function removeTheme(index: number): void {
  savedThemes.value = savedThemes.value.filter((_, i) => i !== index)
}
