// Agent 模式：換美化包。名稱寫錯時把清單給他，讓他自己改。
import type { ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { findLook, findPlaces, looks, report, wear } from './logic/looks'

const t = (key: string, args: Record<string, unknown>): string => i18n.global.t(`store.agentTools.${key}`, args)

export const tools: ToolDef[] = [{
  name: 'look_change', label: 'store.agentTools.look', icon: 'palette', guide: 'store.agentTools.lookGuide', kind: 'write', input: ['name', 'where?'], instead: 'look', defaultPermission: 'allow',
  run: async ({ name, where }) => {
    const look = findLook(name)
    if (!look) return { text: t('none', { name, names: looks().map((l) => l.name).join('、') }), brief: t('none', { name, names: '…' }) }
    const changed = wear(look, findPlaces(where))
    return changed.length ? { text: `${i18n.global.t('store.links.look')}：${report(look, changed)}`, brief: report(look, changed) } : t('same', { name: look.name })
  },
}]
