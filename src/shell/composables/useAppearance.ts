// 設定頁「外觀」區的狀態：主題、介面大小、玻璃強度、語言、電腦版填滿視窗。
import { computed, ref } from 'vue'
import { themeMode, setThemeMode, setGlassLevel, uiSize, setUiSize, type ThemeMode, type GlassLevel, type UiSize } from '@/core/theme'
import { setLocale, i18n, type Locale } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'

export const fillWindow = ref<boolean>(readSetting('desktop.fill', false))

export function useAppearance() {
  const theme = computed({ get: () => themeMode.value, set: (v: string) => setThemeMode(v as ThemeMode) })
  const glassLite = computed({
    get: () => document.documentElement.dataset.glass === 'lite',
    set: (v: boolean) => setGlassLevel((v ? 'lite' : 'full') as GlassLevel),
  })
  const size = computed({ get: () => uiSize.value, set: (v: string) => setUiSize(v as UiSize) })
  const locale = computed({ get: () => i18n.global.locale.value, set: (v: string) => setLocale(v as Locale) })
  const fill = computed({
    get: () => fillWindow.value,
    set: (v: boolean) => { fillWindow.value = v; writeSetting('desktop.fill', v) },
  })
  return { theme, size, glassLite, locale, fill }
}
