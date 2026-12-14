// 使用者自己的主畫面排版（編輯模式刪掉／加回的結果）。存起來，沒存過就用預設排版。
import { computed, reactive, watch } from 'vue'
import { installed, isEnabled } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import { DEFAULT_DOCK, DEFAULT_PAGES, SHELL_IDS, type HomeItem, type HomePage } from './homeLayout'

interface Saved { v?: number; pages: HomePage[]; dock: HomeItem[] }
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T
const VERSION = 2

/**
 * 第 1 版的 shell:settings 是「美化」。第 2 版起美化和設置分成兩個 App：舊的改名成美化，後面補上設置。
 * 主頁放不下第三排，所以右頁已經有小遊戲組件時，用設置換掉主頁的小遊戲圖示（組件標題也能進小遊戲）。
 */
export function migrate(saved: Saved): Saved {
  if ((saved.v ?? 1) >= VERSION) return saved
  const settings: HomeItem = { kind: 'shell', id: 'settings' }
  for (const page of saved.pages) {
    const i = page.items.findIndex((it) => it.kind === 'shell')
    if (i >= 0) page.items.splice(i, 1, { kind: 'shell', id: 'beautify' })
  }
  const main = saved.pages.find((p) => p.id === 'main') ?? saved.pages[0]
  const games = main?.items.findIndex((it) => it.kind === 'app' && it.feature === 'games') ?? -1
  const hasWidget = saved.pages.some((p) => p.items.some((it) => it.kind === 'widget' && it.feature === 'games'))
  if (main && games >= 0 && hasWidget) main.items.splice(games, 1)
  main?.items.push(settings)
  return { ...saved, v: VERSION }
}

export const layout = reactive<Saved>(migrate(readSetting<Saved>('home.layout', { v: VERSION, pages: clone(DEFAULT_PAGES), dock: clone(DEFAULT_DOCK) })))
watch(layout, (v) => writeSetting('home.layout', v), { deep: true })

export function itemKey(item: HomeItem): string {
  if (item.kind === 'shell') return `shell:${item.id}`
  return item.kind === 'app' ? `app:${item.feature}` : `widget:${item.feature}/${item.widget}`
}

export function removeItem(key: string): void {
  for (const page of layout.pages) {
    const i = page.items.findIndex((it) => itemKey(it) === key)
    if (i >= 0) page.items.splice(i, 1)
  }
}

export function addItem(item: HomeItem, pageId: HomePage['id']): void {
  const page = layout.pages.find((p) => p.id === pageId) ?? layout.pages[0]
  if (!page.items.some((it) => itemKey(it) === itemKey(item))) page.items.push(item)
}

export function resetLayout(): void {
  layout.pages = clone(DEFAULT_PAGES)
  layout.dock = clone(DEFAULT_DOCK)
}

/** 可以加回桌面的東西：已安裝、已開啟、目前不在任何一頁上。 */
export const addable = computed<HomeItem[]>(() => {
  const present = new Set([...layout.pages.flatMap((p) => p.items), ...layout.dock].map(itemKey))
  const all: HomeItem[] = SHELL_IDS.map((id) => ({ kind: 'shell', id }))
  for (const f of installed.value) {
    if (!isEnabled(f.id)) continue
    for (const w of f.widgets ?? []) all.push({ kind: 'widget', feature: f.id, widget: w.id })
    if (f.homeIcon) all.push({ kind: 'app', feature: f.id })
  }
  return all.filter((it) => !present.has(itemKey(it)))
})
