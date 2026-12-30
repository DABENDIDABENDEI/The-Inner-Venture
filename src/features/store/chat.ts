// 應用商城和聊天：說一聲，他就替你換美化包。
import type { ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { findLook, findPlaces, looks, report, wear, wearing } from './logic/looks'

export const chat: ChatExtension = {
  actions: [{
    tag: 'look', label: 'store.links.look', short: 'store.links.lookShort', icon: 'palette', guide: 'store.links.lookGuide', defaultOn: true, anywhere: true,
    state: async () => i18n.global.t('store.links.now', { now: wearing(), names: looks().map((l) => l.name).join('、') }),
    run: async (text) => {
      const [name, where] = text.split(/[｜|]/)
      const look = findLook(name)
      const changed = look ? wear(look, findPlaces(where)) : []
      return look && changed.length ? report(look, changed) : false
    },
  }],
}
