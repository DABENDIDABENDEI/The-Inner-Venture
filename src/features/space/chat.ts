// 空間和聊天：他可以自己發動態，也會看到你最近發的。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { SpaceRepo } from './data/repo'

const DAYS = 3 * 86_400_000
const repo = (): Promise<SpaceRepo> => loadRepo<SpaceRepo>('space')

export const chat: ChatExtension = {
  knows: [{
    id: 'recent', label: 'space.links.recent', defaultOn: true,
    // 範例動態沒有 at，不算是你真的發過的。
    build: async () => {
      const mine = (await (await repo()).feed()).filter((p) => p.author === 'me' && p.at && Date.now() - p.at < DAYS).slice(0, 3)
      return mine.length ? `${i18n.global.t('space.links.recentText')}\n${mine.map((p) => `「${p.text}」`).join('\n')}` : ''
    },
  }],
  actions: [{
    tag: 'post', label: 'space.links.post', guide: 'space.links.postGuide', defaultOn: true,
    run: async (text, { characterId }) => { if (characterId) await (await repo()).publishAs(characterId, text) },
  }],
}
