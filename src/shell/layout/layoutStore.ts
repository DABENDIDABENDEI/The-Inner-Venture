// 使用者自己的主畫面排版（編輯模式刪掉／加回的結果）。存起來，沒存過就用預設排版。
import { computed, reactive, watch } from 'vue'
import { installed, isEnabled, type WidgetSize } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import { BUILTIN_PAGES, DEFAULT_DOCK, DEFAULT_PAGES, SHELL_IDS, type HomeItem, type HomePage } from './homeLayout'

interface Saved { v?: number; pages: HomePage[]; dock: HomeItem[] }
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T
const VERSION = 3

/**
 * 第 1 版的 shell:settings 是「美化」。第 2 版起美化和設置分成兩個 App：舊的改名成美化，後面補上設置。
 * 第 3 版：小遊戲圖示放回主頁（第 2 版曾經拿掉）；主頁放不下時改由 useFitPages 收緊時鐘。
 */
export function migrate(saved: Saved): Saved {
  if ((saved.v ?? 1) >= VERSION) return saved
  const settings: HomeItem = { kind: 'shell', id: 'settings' }
  if ((saved.v ?? 1) < 2) {
    for (const page of saved.pages) {
      const i = page.items.findIndex((it) => it.kind === 'shell')
      if (i >= 0) page.items.splice(i, 1, { kind: 'shell', id: 'beautify' })
    }
  }
  const main = saved.pages.find((p) => p.id === 'main') ?? saved.pages[0]
  const has = (match: (it: HomeItem) => boolean) => [...saved.pages.flatMap((p) => p.items), ...saved.dock].some(match)
  if (!has((it) => it.kind === 'shell' && it.id === 'settings')) main?.items.push(settings)
  if (main && !has((it) => it.kind === 'app' && it.feature === 'games')) {
    const store = main.items.findIndex((it) => it.kind === 'app' && it.feature === 'store')
    main.items.splice(store >= 0 ? store + 1 : main.items.length, 0, { kind: 'app', feature: 'games' })
  }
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

/** 在最後面加一頁空白頁，回傳它的位置。 */
export function addPage(): number {
  let n = layout.pages.length + 1
  while (layout.pages.some((p) => p.id === `p${n}`)) n++
  layout.pages.push({ id: `p${n}`, header: 'small-clock', items: [] })
  return layout.pages.length - 1
}

/** 把某一頁的 key 擠到下一頁最前面；沒有下一頁就加一頁。 */
export function pushToNextPage(key: string, pageIndex: number): void {
  const src = layout.pages[pageIndex]?.items
  const at = src?.findIndex((it) => itemKey(it) === key) ?? -1
  if (!src || at < 0) return
  const next = layout.pages[pageIndex + 1] ?? layout.pages[addPage()]
  next.items.unshift(...src.splice(at, 1))
}

/** 拿掉自動加出來、現在是空的頁（內建的三頁永遠留著）。 */
export function pruneEmptyPages(): void {
  layout.pages = layout.pages.filter((p) => BUILTIN_PAGES.includes(p.id) || p.items.length > 0)
}

/** 改組件的尺寸（拖右下角）。 */
export function setItemSize(key: string, size: WidgetSize): void {
  for (const page of layout.pages) {
    const item = page.items.find((it) => itemKey(it) === key)
    if (item?.kind === 'widget') item.size = size
  }
}

/** 組件放在這一頁最上面（看得到），App 接在最後；放不下的由 usePageSpill 擠到下一頁。 */
export function addItem(item: HomeItem, pageId: HomePage['id']): void {
  const page = layout.pages.find((p) => p.id === pageId) ?? layout.pages[0]
  if (page.items.some((it) => itemKey(it) === itemKey(item))) return
  if (item.kind === 'widget') page.items.unshift(item)
  else page.items.push(item)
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
