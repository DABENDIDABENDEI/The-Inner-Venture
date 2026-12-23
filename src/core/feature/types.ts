// 功能模組 manifest 的型別。改欄位時要一起改外殼的讀取邏輯和 docs/adding-a-feature.md。
import type { Component } from 'vue'
import type { Locale } from '@/core/i18n'

type Lazy<T> = () => Promise<{ default: T }>
export type LazyComponent = Lazy<Component>

export type Permission = 'allow' | 'ask' | 'deny'
export type BackupMode = 'small' | 'stream' | false
export type WidgetSize = '2x2' | '4x2' | '4x4' | '4x1'

export interface WidgetDef {
  id: string
  /** 預設尺寸。 */
  size: WidgetSize
  /** 另外還能拉成的尺寸（編輯模式拖右下角）。組件會收到 `size` prop，要自己排好每一種。 */
  sizes?: WidgetSize[]
  component: LazyComponent
}

export interface TableDef {
  name: string
  version: number
  backup: BackupMode
  sync: boolean
  migrate?: Record<number, (row: unknown) => unknown>
}

export interface ToolDef {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  defaultPermission: Permission
  run: (input: unknown, ctx: unknown) => Promise<unknown>
}

export interface LinkDef {
  id: string
  label: string
  on: string
  run: (payload: unknown, ctx: unknown) => void | Promise<void>
  defaultOn: boolean
}

export interface ChatExtension {
  plusMenu?: { id: string; label: string; screen: string }[]
  cards?: { type: string; component: LazyComponent }[]
  promptFragments?: { section: string; build: (ctx: unknown) => string | Promise<string> }[]
  replyTags?: { tag: string; parse: (raw: string) => unknown; hideFromChat?: boolean; hideFromVoice?: boolean }[]
}

export interface FeatureManifest {
  id: string
  /** 語言檔 key */
  name: string
  /** src/ui 的圖示名稱 */
  icon: string
  locales?: Partial<Record<Locale, () => Promise<{ default: Record<string, unknown> }>>>
  requires?: string[]
  /** 固定開著、不能關。給管理其他功能的應用商城用，關掉就沒有地方再打開了。 */
  alwaysOn?: boolean
  screens?: Record<string, LazyComponent>
  homeIcon?: { screen: string }
  widgets?: WidgetDef[]
  settings?: { component: LazyComponent; defaults?: Record<string, unknown> }
  data?: { mock: () => Promise<unknown>; real?: () => Promise<unknown> }
  tables?: TableDef[]
  chat?: ChatExtension
  tools?: ToolDef[]
  links?: LinkDef[]
  emits?: string[]
  ai?: { slots: string[] }
  prompts?: { id: string; version: number; text: Record<Locale, string> }[]
}
