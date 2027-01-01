// 主畫面預設排版（左頁、主頁、右頁、Dock）。之後編輯模式會把使用者的排版存起來覆蓋這份。
// 指到不存在或關閉的功能時，那一格自動略過，不會壞掉。
import type { WidgetSize } from '@/core/feature'
import type { Cell } from './cells'
/** 外殼自己的 App：設置、美化、幫助（不是功能模組，但和其他 App 一樣放在桌面上）。 */
export type ShellId = 'settings' | 'beautify' | 'help'
export const SHELL_IDS: ShellId[] = ['settings', 'beautify', 'help']

/** at：使用者自己擺的位置（第幾欄第幾列，只有手機的頁用）；沒有就自動排。 */
export type HomeItem = { at?: Cell } & (
  | { kind: 'app'; feature: string }
  /**
   * size：使用者拉過的尺寸；沒有就用組件的預設尺寸。
   * id：同一個組件放第二份以上時才有，用來分開記位置、尺寸和外觀。第一份（和舊排版）沒有 id。
   */
  | { kind: 'widget'; feature: string; widget: string; size?: WidgetSize; id?: string }
  | { kind: 'shell'; id: ShellId }
)

/** 桌面上每一格的唯一鍵：排版、拖動、外觀設定都用它。 */
export function itemKey(item: HomeItem): string {
  if (item.kind === 'shell') return `shell:${item.id}`
  if (item.kind === 'app') return `app:${item.feature}`
  return `widget:${item.feature}/${item.widget}${item.id ? `#${item.id}` : ''}`
}

export interface HomePage {
  /** 'left'、'main'、'right' 是內建的三頁；放不下時自動加的頁是 'p' 開頭（見 layoutStore 的 addPage）。 */
  id: string
  header: 'big-clock' | 'small-clock'
  items: HomeItem[]
}

export const DEFAULT_PAGES: HomePage[] = [
  {
    id: 'left', header: 'small-clock', items: [
      { kind: 'widget', feature: 'calendar', widget: 'month' },
      { kind: 'widget', feature: 'weather', widget: 'now' },
      { kind: 'widget', feature: 'sms', widget: 'unread', size: '2x2' },
    ],
  },
  {
    id: 'main', header: 'big-clock', items: [
      { kind: 'widget', feature: 'photo-wall', widget: 'grid' },
      { kind: 'widget', feature: 'notes', widget: 'latest' },
      { kind: 'app', feature: 'worldbook' },
      { kind: 'app', feature: 'prompts' },
      { kind: 'app', feature: 'character' },
      { kind: 'app', feature: 'persona' },
      { kind: 'app', feature: 'store' },
      { kind: 'app', feature: 'games' },
      { kind: 'app', feature: 'music' },
      { kind: 'app', feature: 'wallet' },
      { kind: 'shell', id: 'beautify' },
      { kind: 'shell', id: 'settings' },
      { kind: 'shell', id: 'help' },
    ],
  },
  {
    id: 'right', header: 'small-clock', items: [
      { kind: 'widget', feature: 'pomodoro', widget: 'timer' },
      { kind: 'widget', feature: 'diary', widget: 'latest' },
      { kind: 'widget', feature: 'letters', widget: 'mailbox' },
      { kind: 'widget', feature: 'music', widget: 'now-playing', size: '4x1' },
      { kind: 'widget', feature: 'games', widget: 'continue' },
    ],
  },
]

export const DEFAULT_DOCK: HomeItem[] = [
  { kind: 'app', feature: 'chat' },
  { kind: 'app', feature: 'sms' },
  { kind: 'app', feature: 'space' },
  { kind: 'app', feature: 'his-phone' },
]

/** 寬畫面（電腦）的兩區：右邊的大區域（'wide'）和側邊欄（'side'）。App 和組件都可以放在任一邊；和手機的排版分開存。 */
/** 圖示剛好排滿兩排，組件才放得進同一屏；幫助從設置和每頁的「?」進去。 */
const NOT_WIDE = ['app:music', 'app:wallet', 'shell:help']

export const DEFAULT_WIDE: HomePage[] = [
  {
    id: 'wide', header: 'small-clock', items: [
      ...DEFAULT_DOCK,
      ...DEFAULT_PAGES[1].items.filter((it) => it.kind !== 'widget' && !NOT_WIDE.includes(itemKey(it))),
      { kind: 'widget', feature: 'notes', widget: 'latest', size: '4x2' },
      { kind: 'widget', feature: 'photo-wall', widget: 'grid' },
      { kind: 'widget', feature: 'pomodoro', widget: 'timer', size: '2x2' },
    ],
  },
  {
    id: 'side', header: 'small-clock', items: [
      { kind: 'widget', feature: 'calendar', widget: 'month' },
      { kind: 'widget', feature: 'weather', widget: 'now', size: '4x1' },
      { kind: 'widget', feature: 'music', widget: 'now-playing' },
    ],
  },
  {
    id: 'p3', header: 'small-clock', items: [
      { kind: 'widget', feature: 'diary', widget: 'latest' },
      { kind: 'widget', feature: 'letters', widget: 'mailbox' },
      { kind: 'widget', feature: 'games', widget: 'continue', size: '2x2' },
      { kind: 'widget', feature: 'sms', widget: 'unread', size: '2x2' },
      { kind: 'widget', feature: 'wallet', widget: 'purse' },
    ],
  },
]

export const MAIN_PAGE_INDEX = 1
/** 空了也留著的頁；'wide'、'side' 是寬畫面的第一頁和側邊欄。 */
export const BUILTIN_PAGES = ['left', 'main', 'right', 'wide', 'side']

/** 把幫助放上桌面：設置在這一頁就接在它後面，不然放最後。 */
export function addHelp(items: HomeItem[] = []): void {
  const at = items.findIndex((it) => it.kind === 'shell' && it.id === 'settings')
  items.splice(at >= 0 ? at + 1 : items.length, 0, { kind: 'shell', id: 'help' })
}
