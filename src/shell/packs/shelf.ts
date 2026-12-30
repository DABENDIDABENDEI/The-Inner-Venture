// 把美化包登記到 core 的窗口，讓應用商城和聊天裡的角色也能換。
import { i18n } from '@/core/i18n'
import { lookShelf } from '@/core/theme'
import { picks } from '../customize/store'
import MiniPhone from './MiniPhone.vue'
import PackStage from './PackStage.vue'
import { known, myPacks } from './mine'
import { PACKS, isPack } from './packs'

export function openShelf(): void {
  lookShelf.value = {
    list: () => [
      ...PACKS.map((id) => ({ id, name: i18n.global.t(`shell.packs.names.${id}`), mine: false })),
      ...myPacks.value.map((p) => ({ id: p.id, name: p.name, mine: true })),
    ],
    at: (place) => known(picks[place]),
    use(id, places) {
      if (!isPack(id)) return
      for (const p of places) picks[p] = id
      // 整套換掉，「僅更換圖示」就不算數了。
      if (places.includes('home')) picks.icons = false
    },
    preview: MiniPhone,
    stage: PackStage,
  }
}
