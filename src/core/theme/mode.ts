import { ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

export type ThemeMode = 'light' | 'dark' | 'auto'
export type GlassLevel = 'full' | 'lite'
/** 介面大小：小、中、大。整個 App 依比例縮放，主畫面和 App 內頁一起變。 */
export type UiSize = 'small' | 'medium' | 'large'

export const themeMode = ref<ThemeMode>('auto')
export const resolvedTheme = ref<'light' | 'dark'>('light')
export const glassLevel = ref<GlassLevel>('full')
export const uiSize = ref<UiSize>('medium')

const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null

function apply(): void {
  const dark = themeMode.value === 'dark' || (themeMode.value === 'auto' && !!media?.matches)
  resolvedTheme.value = dark ? 'dark' : 'light'
  document.documentElement.dataset.theme = resolvedTheme.value
}

export function setThemeMode(mode: ThemeMode): void {
  themeMode.value = mode
  writeSetting('theme', mode)
  apply()
}

export function setGlassLevel(level: GlassLevel): void {
  glassLevel.value = level
  document.documentElement.dataset.glass = level
  writeSetting('glass', level)
}

export function setUiSize(size: UiSize): void {
  uiSize.value = size
  document.documentElement.dataset.size = size
  writeSetting('ui.size', size)
}

export function restoreTheme(): void {
  themeMode.value = readSetting<ThemeMode>('theme', 'auto')
  apply()
  media?.addEventListener('change', apply)
  setGlassLevel(readSetting<GlassLevel>('glass', 'full'))
  setUiSize(readSetting<UiSize>('ui.size', 'medium'))
}
