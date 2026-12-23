// 把牆上的照片分享到聊天。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { PhotoRepo } from './data/repo'

export const chat: ChatExtension = {
  shares: [{
    id: 'photo', label: 'photo-wall.links.share', icon: 'photo',
    list: async () => (await (await loadRepo<PhotoRepo>('photo-wall')).list()).slice(0, 20).map((p) => ({
      title: p.caption, note: p.date, seed: p.tone, src: p.src, text: i18n.global.t(`photo-wall.links.${p.by}`, { caption: p.caption }), link: { feature: 'photo-wall' },
    })),
  }],
}
