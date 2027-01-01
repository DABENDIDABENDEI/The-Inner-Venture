// 幫助的內容：每個功能語言檔裡的 help（介紹、用法、常見問題），加上外殼自己的。這裡只負責收集和搜尋，文字不寫在程式裡。
import type { RouteLocationRaw } from 'vue-router'
import { featureRoute, installed, isUsable } from '@/core/feature'
import { currentLocale, i18n, LOCALES, type Locale } from '@/core/i18n'

/** words：其他常見的問法，只用來搜尋，不顯示。 */
export interface Faq { topic: string; id: string; q: string; a: string; words: string }
/** id 也是頁面代號：AI 回答裡的 [[id]] 會變成前往那一頁的按鈕。 */
export interface Topic { id: string; name: string; icon: string; key: string; intro: string; tips: string[]; faq: Faq[]; to?: RouteLocationRaw }

const SHELL: { id: string; name: string; icon: string; key: string; to?: RouteLocationRaw }[] = [
  { id: 'about', name: 'shell.about.name', icon: 'info', key: 'shell.about.help' },
  { id: 'api', name: 'shell.settings.apiProfiles', icon: 'bolt', key: 'shell.api.help', to: { name: 'settings-api' } },
  { id: 'voice', name: 'shell.voice.title', icon: 'mic', key: 'shell.voice.help', to: { name: 'settings-voice' } },
  { id: 'lock', name: 'shell.lock.title', icon: 'lock', key: 'shell.lock.help', to: { name: 'settings-lock' } },
  { id: 'settings', name: 'shell.settings.title', icon: 'gear', key: 'shell.settings.help', to: { name: 'settings' } },
  { id: 'home', name: 'shell.packs.places.home', icon: 'phone', key: 'shell.home.help', to: { name: 'home' } },
  { id: 'beautify', name: 'shell.studio.title', icon: 'sparkle', key: 'shell.studio.help', to: { name: 'theme-studio' } },
  { id: 'maker', name: 'shell.maker.title', icon: 'palette', key: 'shell.maker.help', to: { name: 'pack-edit', params: { id: 'new' } } },
  { id: 'backup', name: 'shell.settings.backup', icon: 'upload', key: 'shell.backup.help', to: { name: 'settings-backup' } },
  { id: 'storage', name: 'shell.settings.storage', icon: 'archive', key: 'shell.storage.help', to: { name: 'settings-storage' } },
]

type Tree = Record<string, unknown>
const at = (key: string, locale: Locale): Tree => key.split('.').reduce<Tree>((o, k) => (o?.[k] ?? {}) as Tree, i18n.global.getLocaleMessage(locale) as Tree)

export function topicsIn(locale: Locale = currentLocale()): Topic[] {
  const t = (key: string): string => i18n.global.t(key, {}, { locale })
  const read = ({ id, name, icon, key, to }: (typeof SHELL)[number]): Topic => ({
    id, icon, key, to, name: t(name), intro: t(`${key}.intro`), tips: t(`${key}.tips`).split('\n').filter(Boolean),
    faq: Object.keys((at(key, locale).faq ?? {}) as Tree).map((q) => ({ topic: id, id: q, q: t(`${key}.faq.${q}.q`), a: t(`${key}.faq.${q}.a`), words: i18n.global.te(`${key}.faq.${q}.k`, locale) ? t(`${key}.faq.${q}.k`) : '' })),
  })
  const features = installed.value.filter((f) => i18n.global.te(`${f.id}.help.intro`, locale))
    .map((f) => ({ id: f.id, name: f.name, icon: f.icon, key: `${f.id}.help`, to: f.homeIcon && isUsable(f.id) ? featureRoute(f.id, f.homeIcon.screen) : undefined }))
  return [SHELL[0], SHELL[1], ...features, ...SHELL.slice(2)].map(read)
}

/** 問句裡幾乎每句都有的字，拿來比對沒有意義。 */
const FILLER = /怎麼辦|怎么办|為什麼|为什么|怎麼|怎么|什麼|什么|如何|可以|是否|請問|请问|我想|一下|哪裡|哪里|沒有|没有|不能|無法|无法|[嗎吗呢啊的了嘛吧我要有在是]/g
/** isn’t、won’t、no 都當作 not。 */
const NOT = /n[’']t\b|\bno\b/g
const SMALL = /\b(?:how|what|why|when|where|which|who|can|could|do|does|did|is|are|was|the|an|to|in|on|of|for|my|me|it|its|and|or|there|he|she|him|her|his|they|them|has|have|wo|ca|i|a|s)\b/g
/** 拆成比對用的小塊：英文數字一個詞，中文兩個字一組。 */
export function pieces(text: string): Set<string> {
  const clean = text.toLowerCase().replace(NOT, ' not ').replace(/[’']/g, ' ').replace(FILLER, ' ').replace(SMALL, ' ')
  const out = new Set(clean.match(/[a-z0-9]{2,}/g) ?? [])
  for (const run of clean.match(/[\u3400-\u9fff]+/g) ?? []) {
    if (run.length === 1) out.add(run)
    for (let i = 0; i + 1 < run.length; i++) out.add(run.slice(i, i + 2))
  }
  return out
}
const share = (asked: Set<string>, text: string): number => {
  const low = text.toLowerCase()
  return [...asked].filter((p) => low.includes(p)).length / asked.size
}

/** 找最相關的幾題，用目前的語言回傳。簡體和繁體都比對，打哪一種都找得到。page：從哪一頁來的，那一頁的排前面一點。 */
export function searchFaq(question: string, { limit = 5, page = '' }: { limit?: number; page?: string } = {}): Faq[] {
  const asked = pieces(question)
  if (!asked.size) return []
  const best = new Map<string, number>()
  for (const locale of LOCALES) {
    for (const topic of topicsIn(locale)) {
      const near = share(asked, topic.name) * 0.4 + (topic.id === page ? 0.1 : 0)
      for (const f of topic.faq) {
        const hit = share(asked, `${f.q} ${f.words}`) + share(asked, f.a) * 0.45
        const key = `${topic.id}/${f.id}`
        if (hit > 0) best.set(key, Math.max(best.get(key) ?? 0, hit + near))
      }
    }
  }
  const all = new Map(topicsIn().flatMap((x) => x.faq).map((f) => [`${f.topic}/${f.id}`, f]))
  const ranked = [...best].filter(([, s]) => s >= 0.35).sort((a, b) => b[1] - a[1]).slice(0, limit)
  return ranked.flatMap(([key]) => all.get(key) ?? [])
}
