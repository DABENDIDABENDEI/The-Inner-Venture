import { ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

export type ThemeMode = 'light' | 'dark' | 'auto'
export type GlassLevel = 'full' | 'lite'

export const themeMode = ref<ThemeMode>('auto')
export const resolvedTheme = ref<'light' | 'dark'>('light')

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
  document.documentElement.dataset.glass = level
  writeSetting('glass', level)
}

export function restoreTheme(): void {
  themeMode.value = readSetting<ThemeMode>('theme', 'auto')
  apply()
  media?.addEventListener('change', apply)
  setGlassLevel(readSetting<GlassLevel>('glass', 'full'))
}
