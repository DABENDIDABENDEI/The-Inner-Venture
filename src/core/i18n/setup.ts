import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN.json'

export const LOCALES = ['zh-CN', 'zh-TW', 'en'] as const
export type Locale = (typeof LOCALES)[number]
/** 別的語言沒有的句子用這一種，所以它一定要先載入。 */
export const DEFAULT_LOCALE: Locale = 'zh-CN'

type Messages = Record<string, unknown>
type Loader = () => Promise<{ default: Messages }>

export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  missingWarn: false,
  fallbackWarn: false,
  messages: { 'zh-CN': zhCN, 'zh-TW': {} as typeof zhCN, en: {} as typeof zhCN },
})

/** 把一份語言檔合併進來；namespace 有值時放在那個 key 底下（功能用自己的 id）。 */
export function registerMessages(locale: Locale, messages: Messages, namespace?: string): void {
  const payload = namespace ? { [namespace]: messages } : messages
  i18n.global.mergeLocaleMessage(locale, payload as never)
}

interface Offer { load: Loader; namespace?: string }
const offers = new Map<Locale, Offer[]>()

/** 先登記，用到那種語言時才下載，開 App 時只要下載一種。 */
export function offerMessages(locale: Locale, load: Loader, namespace?: string): void {
  offers.set(locale, [...(offers.get(locale) ?? []), { load, namespace }])
}
offerMessages('zh-TW', () => import('./locales/zh-TW.json'))
offerMessages('en', () => import('./locales/en.json'))

export const isLoaded = (locale: Locale): boolean => !offers.get(locale)?.length
/** 有一份下載失敗就整個失敗，下次再試沒拿到的那幾份。 */
export async function loadLocale(locale: Locale): Promise<void> {
  await Promise.all((offers.get(locale) ?? []).map(async (offer) => {
    const mod = await offer.load()
    const left = offers.get(locale) ?? []
    if (!left.includes(offer)) return
    registerMessages(locale, mod.default, offer.namespace)
    offers.set(locale, left.filter((x) => x !== offer))
  }))
}

/** 拿掉某個功能的文字（功能被移除或關閉時）。 */
export function unregisterNamespace(namespace: string): void {
  for (const locale of LOCALES) {
    const current = { ...(i18n.global.getLocaleMessage(locale) as Messages) }
    delete current[namespace]
    i18n.global.setLocaleMessage(locale, current as never)
  }
}
