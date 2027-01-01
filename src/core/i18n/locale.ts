import { readSetting, writeSetting } from '@/core/storage'
import { i18n, isLoaded, loadLocale, LOCALES, DEFAULT_LOCALE, type Locale } from './setup'

const KEY = 'locale'

function apply(locale: Locale): void {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
  document.documentElement.dataset.locale = locale
  writeSetting(KEY, locale)
}

/** 還沒下載過的語言先下載好再換；下載不到就維持原本的，並且丟出錯誤。 */
export async function setLocale(locale: Locale): Promise<void> {
  if (!isLoaded(locale)) await loadLocale(locale)
  apply(locale)
}

export function currentLocale(): Locale {
  return i18n.global.locale.value as Locale
}

/** 開 App 時用上次選的；文字由外殼接著載入。 */
export function restoreLocale(): void {
  const saved = readSetting<string>(KEY, DEFAULT_LOCALE)
  apply((LOCALES as readonly string[]).includes(saved) ? (saved as Locale) : DEFAULT_LOCALE)
}

/** 同一句話在每種語言的說法。認角色寫的名稱時用：他可能照介面的語言寫，也可能照提示詞的語言寫。 */
export const everyWay = (key: string): string[] => [...new Set(LOCALES.map((locale) => i18n.global.t(key, {}, { locale })))]
