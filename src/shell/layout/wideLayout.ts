// 寬畫面排版的版本轉換。第 1 版只有一區組件，App 固定在側邊欄；第 2 版分成右邊（wide）和側邊欄（side），兩邊都能放。
// 第 3 版多了天氣，第 4 版多了交換日記和信件，第 5 版多了錢包。
import { installed } from '@/core/feature'
import { DEFAULT_WIDE, SHELL_IDS, itemKey, type HomeItem, type HomePage } from './homeLayout'

export interface WideSaved { v?: number; pages: HomePage[] }
export const WIDE_VERSION = 5
const V1_DEFAULT = 'widget:calendar/month,widget:notes/latest,widget:music/now-playing'
/** 換成第 2 版時移到側邊欄的組件；第 2 版側邊欄的預設也是這兩個。 */
const TO_SIDE = ['widget:calendar/month', 'widget:music/now-playing']

export const defaultWide = (): WideSaved => ({ v: WIDE_VERSION, pages: JSON.parse(JSON.stringify(DEFAULT_WIDE)) as HomePage[] })

/** 所有 App，每個一次：順序跟手機一樣（phone 是手機的 Dock 加各頁），手機上沒放的接在後面。 */
export function allApps(phone: HomeItem[]): HomeItem[] {
  const seen = new Set<string>()
  return [
    ...phone,
    ...installed.value.filter((f) => f.homeIcon).map((f): HomeItem => ({ kind: 'app', feature: f.id })),
    ...SHELL_IDS.map((id): HomeItem => ({ kind: 'shell', id })),
  ].filter((it) => it.kind !== 'widget' && !seen.has(itemKey(it)) && !!seen.add(itemKey(it)))
}

/** 每個東西大約佔幾格（12 欄、4 列為一頁）。只是估計，差一點的在編輯時會自動擠到下一頁。 */
const CELLS = { '2x2': 6, '4x1': 6, '4x2': 12, '4x4': 24 }
const PAGE_CELLS = 48

/** 照順序分頁：放不下一頁的放到後面的頁。 */
function paginate(items: HomeItem[]): HomePage[] {
  const pages: HomePage[] = [{ id: 'wide', header: 'small-clock', items: [] }]
  let left = PAGE_CELLS
  for (const it of items) {
    const def = it.kind === 'widget' ? installed.value.find((f) => f.id === it.feature)?.widgets?.find((w) => w.id === it.widget) : undefined
    const need = it.kind === 'widget' ? CELLS[it.size ?? def?.size ?? '4x2'] : 2
    if (need > left) {
      pages.push({ id: `p${pages.length + 2}`, header: 'small-clock', items: [] })
      left = PAGE_CELLS
    }
    pages[pages.length - 1].items.push(it)
    left -= need
  }
  return pages
}

/** 側邊欄沒改過就放天氣組件，改過的在右邊最後加圖示。 */
function addWeather(saved: WideSaved): WideSaved {
  const pages = JSON.parse(JSON.stringify(saved.pages)) as HomePage[]
  const next = { v: 3, pages }
  if (pages.some((p) => p.items.some((it) => it.kind !== 'shell' && it.feature === 'weather'))) return next
  const side = pages.find((p) => p.id === 'side')
  if (side?.items.map(itemKey).join() === TO_SIDE.join()) side.items.splice(1, 0, { kind: 'widget', feature: 'weather', widget: 'now', size: '4x1' })
  else pages.find((p) => p.id !== 'side')?.items.push({ kind: 'app', feature: 'weather' })
  return next
}

/** 沒有翻頁的（只有一頁）多放一頁組件，其他的在最後一頁加圖示。 */
function addPaper(saved: WideSaved): WideSaved {
  const pages = JSON.parse(JSON.stringify(saved.pages)) as HomePage[]
  const missing = ['diary', 'letters'].filter((id) => !pages.some((p) => p.items.some((it) => it.kind !== 'shell' && it.feature === id)))
  const flips = pages.filter((p) => p.id !== 'side')
  if (missing.length === 2 && flips.length === 1) pages.push(JSON.parse(JSON.stringify(DEFAULT_WIDE.at(-1))) as HomePage)
  else flips.at(-1)?.items.push(...missing.map((feature): HomeItem => ({ kind: 'app', feature })))
  return { v: 4, pages }
}

const V4_LAST = 'widget:diary/latest,widget:letters/mailbox,widget:games/continue,widget:sms/unread'
/** 最後一頁沒改過就放組件，改過的在那一頁加圖示。 */
function addWallet(saved: WideSaved): WideSaved {
  const pages = JSON.parse(JSON.stringify(saved.pages)) as HomePage[]
  const last = pages.filter((p) => p.id !== 'side').at(-1)
  const there = pages.some((p) => p.items.some((it) => it.kind !== 'shell' && it.feature === 'wallet'))
  if (!there) last?.items.push(last.items.map(itemKey).join() === V4_LAST ? { kind: 'widget', feature: 'wallet', widget: 'purse' } : { kind: 'app', feature: 'wallet' })
  return { v: WIDE_VERSION, pages }
}

/** 沒改過舊預設的直接換成新預設；改過的保留組件，日曆和音樂移到側邊欄，沒有組件代表的 App 放到右邊最前面。 */
export function migrateWide(saved: WideSaved, phone: HomeItem[]): WideSaved {
  if ((saved.v ?? 1) >= WIDE_VERSION) return saved
  if (saved.v === 2) return addWallet(addPaper(addWeather(saved)))
  if (saved.v === 3) return addWallet(addPaper(saved))
  if (saved.v === 4) return addWallet(saved)
  const items = saved.pages[0]?.items ?? []
  if (items.map(itemKey).join() === V1_DEFAULT) return defaultWide()
  const shown = new Set(items.flatMap((it) => (it.kind === 'widget' ? [it.feature] : [])))
  const apps = allApps(phone).filter((it) => it.kind !== 'app' || !shown.has(it.feature))
  const toSide = (it: HomeItem) => TO_SIDE.includes(itemKey(it))
  const [first, ...rest] = paginate([...apps, ...items.filter((it) => !toSide(it))])
  return { v: WIDE_VERSION, pages: [first, { id: 'side', header: 'small-clock', items: items.filter(toSide) }, ...rest] }
}
