// 把排版資料轉成可以顯示的格子：找出 manifest、過濾掉關閉或不存在的功能。
import { computed } from 'vue'
import { installed, isEnabled, featureRoute, type FeatureManifest, type WidgetDef, type WidgetSize } from '@/core/feature'
import type { Cell } from '../layout/cells'
import { itemKey, type HomeItem, type ShellId } from '../layout/homeLayout'

/** 外殼 App 的名字、圖示和去哪裡。 */
export const SHELL_APPS: Record<ShellId, { label: string; icon: string; to: object }> = {
  settings: { label: 'shell.settings.title', icon: 'gear', to: { name: 'settings' } },
  beautify: { label: 'shell.edit.beautify', icon: 'sparkle', to: { name: 'theme-studio' } },
  help: { label: 'shell.help.title', icon: 'help', to: { name: 'help' } },
}

export interface ResolvedApp { key: string; at?: Cell; kind: 'app'; label: string; icon: string; to: object }
export interface ResolvedWidget { key: string; at?: Cell; kind: 'widget'; feature: FeatureManifest; widget: WidgetDef; size: WidgetSize; sizes: WidgetSize[] }
export type ResolvedItem = ResolvedApp | ResolvedWidget

/** 組件能用的尺寸：預設尺寸排第一，再加上 manifest 列出的其他尺寸。 */
export function sizesOf(def: WidgetDef): WidgetSize[] {
  return [def.size, ...(def.sizes ?? []).filter((s) => s !== def.size)]
}

function resolveOne(item: HomeItem, list: FeatureManifest[]): ResolvedItem | null {
  if (item.kind === 'shell') {
    const app = SHELL_APPS[item.id]
    return app ? { key: `shell:${item.id}`, kind: 'app', ...app } : null
  }
  const feature = list.find((f) => f.id === item.feature)
  if (!feature || !isEnabled(feature.id)) return null
  if (item.kind === 'app') {
    if (!feature.homeIcon) return null
    return { key: `app:${feature.id}`, kind: 'app', label: feature.name, icon: feature.icon, to: featureRoute(feature.id, feature.homeIcon.screen) }
  }
  const widget = feature.widgets?.find((w) => w.id === item.widget)
  if (!widget) return null
  const sizes = sizesOf(widget)
  // 存著的尺寸組件不再支援（例如改版拿掉了）時，回到預設尺寸。
  const size = item.size && sizes.includes(item.size) ? item.size : widget.size
  return { key: itemKey(item), kind: 'widget', feature, widget, size, sizes }
}

export function resolveItems(items: HomeItem[]): ResolvedItem[] {
  return items.flatMap((item) => {
    const found = resolveOne(item, installed.value)
    return found ? [{ ...found, at: item.at }] : []
  })
}

export function useHomeItems(items: () => HomeItem[]) {
  return computed(() => resolveItems(items()))
}
