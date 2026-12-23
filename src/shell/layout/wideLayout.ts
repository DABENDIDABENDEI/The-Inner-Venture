// 寬畫面排版的版本轉換。第 1 版只有一區組件，App 固定在側邊欄；第 2 版分成右邊（wide）和側邊欄（side），兩邊都能放。
import { installed } from '@/core/feature'
import { DEFAULT_WIDE, SHELL_IDS, itemKey, type HomeItem, type HomePage } from './homeLayout'

export interface WideSaved { v?: number; pages: HomePage[] }
export const WIDE_VERSION = 2
const V1_DEFAULT = 'widget:calendar/month,widget:notes/latest,widget:music/now-playing'
/** 換成第 2 版時移到側邊欄的組件。 */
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

/** 沒改過舊預設的直接換成新預設；改過的保留組件，日曆和音樂移到側邊欄，沒有組件代表的 App 放到右邊最前面。 */
export function migrateWide(saved: WideSaved, phone: HomeItem[]): WideSaved {
  if ((saved.v ?? 1) >= WIDE_VERSION) return saved
  const items = saved.pages[0]?.items ?? []
  if (items.map(itemKey).join() === V1_DEFAULT) return defaultWide()
  const shown = new Set(items.flatMap((it) => (it.kind === 'widget' ? [it.feature] : [])))
  const apps = allApps(phone).filter((it) => it.kind !== 'app' || !shown.has(it.feature))
  const toSide = (it: HomeItem) => TO_SIDE.includes(itemKey(it))
  const [first, ...rest] = paginate([...apps, ...items.filter((it) => !toSide(it))])
  return { v: WIDE_VERSION, pages: [first, { id: 'side', header: 'small-clock', items: items.filter(toSide) }, ...rest] }
}
