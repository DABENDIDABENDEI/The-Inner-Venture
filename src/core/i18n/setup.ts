import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN.json'
import zhTW from './locales/zh-TW.json'

export const LOCALES = ['zh-CN', 'zh-TW'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'zh-CN'

type Messages = Record<string, unknown>

export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  missingWarn: false,
  fallbackWarn: false,
  messages: { 'zh-CN': zhCN, 'zh-TW': zhTW },
})

/** 把一份語言檔合併進來；namespace 有值時放在那個 key 底下（功能用自己的 id）。 */
export function registerMessages(locale: Locale, messages: Messages, namespace?: string): void {
  const payload = namespace ? { [namespace]: messages } : messages
  i18n.global.mergeLocaleMessage(locale, payload as never)
}

/** 拿掉某個功能的文字（功能被移除或關閉時）。 */
export function unregisterNamespace(namespace: string): void {
  for (const locale of LOCALES) {
    const current = { ...(i18n.global.getLocaleMessage(locale) as Messages) }
    delete current[namespace]
    i18n.global.setLocaleMessage(locale, current as never)
  }
}
