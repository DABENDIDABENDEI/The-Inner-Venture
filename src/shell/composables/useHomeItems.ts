// 把排版資料轉成可以顯示的格子：找出 manifest、過濾掉關閉或不存在的功能。
import { computed } from 'vue'
import { installed, isEnabled, featureRoute, type FeatureManifest, type WidgetDef } from '@/core/feature'
import type { HomeItem, ShellId } from '../layout/homeLayout'

/** 外殼 App 的名字、圖示和去哪裡。 */
export const SHELL_APPS: Record<ShellId, { label: string; icon: string; to: object }> = {
  settings: { label: 'shell.settings.title', icon: 'gear', to: { name: 'settings' } },
  beautify: { label: 'shell.edit.beautify', icon: 'sparkle', to: { name: 'theme-studio' } },
}

export interface ResolvedApp { key: string; kind: 'app'; label: string; icon: string; to: object }
export interface ResolvedWidget { key: string; kind: 'widget'; feature: FeatureManifest; widget: WidgetDef }
export type ResolvedItem = ResolvedApp | ResolvedWidget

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
  return widget ? { key: `widget:${feature.id}/${widget.id}`, kind: 'widget', feature, widget } : null
}

export function resolveItems(items: HomeItem[]): ResolvedItem[] {
  return items.map((i) => resolveOne(i, installed.value)).filter((i): i is ResolvedItem => !!i)
}

export function useHomeItems(items: () => HomeItem[]) {
  return computed(() => resolveItems(items()))
}
