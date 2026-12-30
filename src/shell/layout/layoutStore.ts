// 使用者自己的主畫面排版（編輯模式刪掉／加回的結果）。存起來，沒存過就用預設排版。
import { computed, reactive, ref, watch } from 'vue'
import { installed, isEnabled, type WidgetSize } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import { resetItem } from '../customize/store'
import { addHelp, BUILTIN_PAGES, DEFAULT_DOCK, DEFAULT_PAGES, SHELL_IDS, itemKey, type HomeItem, type HomePage } from './homeLayout'
import { defaultWide, migrateWide, type WideSaved } from './wideLayout'

interface Saved { v?: number; pages: HomePage[]; dock: HomeItem[] }
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T
const VERSION = 7
/** 第 3 版左頁的預設。 */
const V3_LEFT = 'widget:calendar/month,widget:sms/unread'
/** 第 5 版右頁的預設。 */
const V5_RIGHT = 'widget:pomodoro/timer,widget:music/now-playing,widget:games/continue'

/**
 * 第 1 版的 shell:settings 是「美化」。第 2 版起美化和設置分成兩個 App：舊的改名成美化，後面補上設置。
 * 第 3 版：小遊戲圖示放回主頁（第 2 版曾經拿掉）；主頁放不下時改由 useFitPages 收緊時鐘。
 * 第 4 版：多了天氣。左頁沒改過就換成新的預設，改過的在主頁最後加圖示。
 * 第 5 版：多了幫助，放在設置後面。
 * 第 6 版：多了交換日記和信件。右頁沒改過就換成新的預設，改過的在最後一頁加圖示。
 * 第 7 版：多了錢包。圖示接在音樂後面；主頁沒有音樂的放在最後一頁。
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
  if ((saved.v ?? 1) < 4) addWeather(saved.pages, main, has)
  if (!has((it) => it.kind === 'shell' && it.id === 'help')) addHelp(main?.items)
  addPaper(saved.pages, has)
  addWallet(saved.pages, main, has)
  return { ...saved, v: VERSION }
}

function addWeather(pages: HomePage[], main: HomePage | undefined, has: (match: (it: HomeItem) => boolean) => boolean): void {
  if (has((it) => it.kind !== 'shell' && it.feature === 'weather')) return
  const left = pages.find((p) => p.id === 'left')
  const sized = left?.items.some((it) => it.kind === 'widget' && it.size)
  if (left && !sized && left.items.map(itemKey).join() === V3_LEFT) left.items = clone(DEFAULT_PAGES[0].items)
  else main?.items.push({ kind: 'app', feature: 'weather' })
}

function addPaper(pages: HomePage[], has: (match: (it: HomeItem) => boolean) => boolean): void {
  const right = pages.find((p) => p.id === 'right')
  const missing = ['diary', 'letters'].filter((id) => !has((it) => it.kind !== 'shell' && it.feature === id))
  const sized = right?.items.some((it) => it.kind === 'widget' && it.size)
  if (missing.length === 2 && right && !sized && right.items.map(itemKey).join() === V5_RIGHT) right.items = clone(DEFAULT_PAGES[2].items)
  else pages.at(-1)?.items.push(...missing.map((feature): HomeItem => ({ kind: 'app', feature })))
}

function addWallet(pages: HomePage[], main: HomePage | undefined, has: (match: (it: HomeItem) => boolean) => boolean): void {
  if (has((it) => it.kind !== 'shell' && it.feature === 'wallet')) return
  const icon: HomeItem = { kind: 'app', feature: 'wallet' }
  const at = main?.items.findIndex((it) => itemKey(it) === 'app:music') ?? -1
  if (at >= 0) main?.items.splice(at + 1, 0, icon)
  else pages.at(-1)?.items.push(icon)
}

export const layout = reactive<Saved>(migrate(readSetting<Saved>('home.layout', { v: VERSION, pages: clone(DEFAULT_PAGES), dock: clone(DEFAULT_DOCK) })))
watch(layout, (v) => writeSetting('home.layout', v), { deep: true })

/** 寬畫面自己的排版（右邊和側邊欄兩區），和手機的分開存，互不影響。 */
export const wide = reactive<WideSaved>(readSetting('home.wide', defaultWide()))
watch(wide, (v) => writeSetting('home.wide', v), { deep: true })
/** 把舊的寬畫面排版轉成新的。要知道有哪些 App，所以由 setupShell 在功能登記完以後呼叫。 */
export function upgradeWide(): void {
  Object.assign(wide, migrateWide(wide, [...layout.dock, ...layout.pages.flatMap((p) => p.items)]))
}

/** 目前畫面上是哪一份排版：新增、刪除、拖動、改尺寸都只動這一份。由 HomeHost 切換。 */
export const surface = ref<'phone' | 'wide'>('phone')
export const activePages = (): HomePage[] => (surface.value === 'wide' ? wide.pages : layout.pages)
/** 可以左右翻的頁；側邊欄固定在旁邊，不算一頁。 */
export const flipPages = (): HomePage[] => activePages().filter((p) => p.id !== 'side')

/** 目前這份排版上的所有項目；Dock 是手機才有的。 */
const onScreen = (): HomeItem[] => [...activePages().flatMap((p) => p.items), ...(surface.value === 'wide' ? [] : layout.dock)]

export { itemKey }

/** 從桌面拿掉。多放的那幾份組件（有 id）不會再回來，順便清掉它們的外觀設定。 */
export function removeItem(key: string): void {
  for (const page of activePages()) {
    const i = page.items.findIndex((it) => itemKey(it) === key)
    if (i >= 0) page.items.splice(i, 1)
  }
  if (key.includes('#')) resetItem(key)
}

/** 在最後面加一頁空白頁，回傳它是第幾頁（flipPages 的位置）。 */
export function addPage(): number {
  const pages = activePages()
  let n = pages.length + 1
  while (pages.some((p) => p.id === `p${n}`)) n++
  pages.push({ id: `p${n}`, header: 'small-clock', items: [] })
  return flipPages().length - 1
}

/** 把某一頁的 key 擠到下一頁最前面；沒有下一頁就加一頁。 */
export function pushToNextPage(key: string, pageIndex: number): void {
  const src = flipPages()[pageIndex]?.items
  const at = src?.findIndex((it) => itemKey(it) === key) ?? -1
  if (!src || at < 0) return
  if (pageIndex + 1 >= flipPages().length) addPage()
  const next = flipPages()[pageIndex + 1]
  next.items.unshift(...src.splice(at, 1))
}

/** 拿掉自動加出來、現在是空的頁（內建的頁永遠留著）。 */
export function pruneEmptyPages(): void {
  const data = surface.value === 'wide' ? wide : layout
  data.pages = data.pages.filter((p) => BUILTIN_PAGES.includes(p.id) || p.items.length > 0)
}

/** 寬畫面：這一項現在是不是在側邊欄。 */
export const inSide = (key: string): boolean => !!wide.pages.find((p) => p.id === 'side')?.items.some((it) => itemKey(it) === key)

/** 寬畫面：在側邊欄和右邊的某一頁之間搬，接在最後。 */
export function switchArea(key: string, pageId = 'wide'): void {
  const from = wide.pages.find((p) => p.items.some((it) => itemKey(it) === key))
  const to = wide.pages.find((p) => p.id === (from?.id === 'side' ? pageId : 'side'))
  if (from && to) to.items.push(...from.items.splice(from.items.findIndex((it) => itemKey(it) === key), 1))
}

/** 改組件的尺寸（拖右下角）。 */
export function setItemSize(key: string, size: WidgetSize): void {
  for (const page of activePages()) {
    const item = page.items.find((it) => itemKey(it) === key)
    if (item?.kind === 'widget') item.size = size
  }
}

const onDesk = (key: string) => onScreen().some((it) => itemKey(it) === key)

/** 同一個組件在桌面上有幾份。 */
export function widgetCount(feature: string, widget: string): number {
  return activePages().flatMap((p) => p.items).filter((it) => it.kind === 'widget' && it.feature === feature && it.widget === widget).length
}

/**
 * 組件放在這一頁最上面（看得到），App 接在最後；放不下的由 usePageSpill 擠到下一頁。
 * 組件已經在桌面上時再放一份，給它一個新的 id；App 一樣的就不重複加。回傳新項目的鍵。
 */
export function addItem(item: HomeItem, pageId: HomePage['id']): string {
  const page = activePages().find((p) => p.id === pageId) ?? activePages()[0]
  if (item.kind !== 'widget') {
    if (!onDesk(itemKey(item))) page.items.push(item)
    return itemKey(item)
  }
  const copy = { ...item }
  while (onDesk(itemKey(copy))) copy.id = Math.random().toString(36).slice(2, 8)
  page.items.unshift(copy)
  return itemKey(copy)
}

export function resetLayout(): void {
  layout.pages = clone(DEFAULT_PAGES)
  layout.dock = clone(DEFAULT_DOCK)
  Object.assign(wide, defaultWide())
}

/** 可以加到桌面的東西：已安裝、已開啟的組件，和目前不在桌面上的 App。 */
export const addable = computed<HomeItem[]>(() => {
  const present = new Set(onScreen().map(itemKey))
  const all: HomeItem[] = SHELL_IDS.map((id) => ({ kind: 'shell', id }))
  const widgets: HomeItem[] = []
  for (const f of installed.value) {
    if (!isEnabled(f.id)) continue
    for (const w of f.widgets ?? []) widgets.push({ kind: 'widget', feature: f.id, widget: w.id })
    if (f.homeIcon) all.push({ kind: 'app', feature: f.id })
  }
  // 組件可以放好幾份，所以一直都列出來；App 只列不在桌面上的。
  return [...widgets, ...all.filter((it) => !present.has(itemKey(it)))]
})
