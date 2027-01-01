// 設定頁「外觀」區的狀態：主題、介面大小、玻璃強度、語言。
import { computed } from 'vue'
import { glassLevel, themeMode, setThemeMode, setGlassLevel, uiSize, setUiSize, type ThemeMode, type UiSize } from '@/core/theme'
import { setLocale, i18n, type Locale } from '@/core/i18n'
import { showToast } from '@/ui'

export function useAppearance() {
  const theme = computed({ get: () => themeMode.value, set: (v: string) => setThemeMode(v as ThemeMode) })
  const glassLite = computed({
    get: () => glassLevel.value === 'lite',
    set: (v: boolean) => setGlassLevel(v ? 'lite' : 'full'),
  })
  const size = computed({ get: () => uiSize.value, set: (v: string) => setUiSize(v as UiSize) })
  const locale = computed({ get: () => i18n.global.locale.value, set: (v: string) => void setLocale(v as Locale).catch(() => showToast(i18n.global.t('common.loadFailed'))) })
  return { theme, size, glassLite, locale }
}
