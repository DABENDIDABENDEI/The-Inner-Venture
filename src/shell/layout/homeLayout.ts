// 主畫面預設排版（左頁、主頁、右頁、Dock）。之後編輯模式會把使用者的排版存起來覆蓋這份。
// 指到不存在或關閉的功能時，那一格自動略過，不會壞掉。
import type { WidgetSize } from '@/core/feature'
/** 外殼自己的 App：設置、美化（不是功能模組，但和其他 App 一樣放在桌面上）。 */
export type ShellId = 'settings' | 'beautify'
export const SHELL_IDS: ShellId[] = ['settings', 'beautify']

export type HomeItem =
  | { kind: 'app'; feature: string }
  /** size：使用者拉過的尺寸；沒有就用組件的預設尺寸。 */
  | { kind: 'widget'; feature: string; widget: string; size?: WidgetSize }
  | { kind: 'shell'; id: ShellId }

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
      { kind: 'widget', feature: 'sms', widget: 'unread' },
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
      { kind: 'shell', id: 'beautify' },
      { kind: 'shell', id: 'settings' },
    ],
  },
  {
    id: 'right', header: 'small-clock', items: [
      { kind: 'widget', feature: 'pomodoro', widget: 'timer' },
      { kind: 'widget', feature: 'music', widget: 'now-playing' },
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

export const MAIN_PAGE_INDEX = 1
export const BUILTIN_PAGES = ['left', 'main', 'right']
