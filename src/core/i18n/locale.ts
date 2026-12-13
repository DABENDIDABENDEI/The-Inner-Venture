import { readSetting, writeSetting } from '@/core/storage'
import { i18n, LOCALES, DEFAULT_LOCALE, type Locale } from './setup'

const KEY = 'locale'

function applyToDocument(locale: Locale): void {
  document.documentElement.lang = locale
  document.documentElement.dataset.locale = locale
}

export function setLocale(locale: Locale): void {
  i18n.global.locale.value = locale
  applyToDocument(locale)
  writeSetting(KEY, locale)
}

export function currentLocale(): Locale {
  return i18n.global.locale.value as Locale
}

export function restoreLocale(): void {
  const saved = readSetting<string>(KEY, DEFAULT_LOCALE)
  setLocale((LOCALES as readonly string[]).includes(saved) ? (saved as Locale) : DEFAULT_LOCALE)
}
