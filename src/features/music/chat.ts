// 音樂和聊天：他知道你在聽什麼；可以把歌分享給他。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { MusicRepo } from './data/repo'
import { nowListening } from './composables/usePlayback'
import type { Track } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`music.links.${key}`, args)
const card = (x: Track) => ({
  title: x.title, note: x.artist, seed: x.cover, text: t('shareText', { title: x.title, artist: x.artist }), link: { feature: 'music', screen: 'player' },
})

export const chat: ChatExtension = {
  knows: [{
    id: 'listening', label: 'music.links.listening', short: 'music.links.listeningShort', icon: 'music', defaultOn: true,
    build: async () => {
      const x = nowListening()
      return x ? t('listeningText', { title: x.title, artist: x.artist }) : ''
    },
  }],
  shares: [{
    id: 'song', label: 'music.links.song', icon: 'music',
    list: async () => {
      const now = nowListening()
      const recent = await (await loadRepo<MusicRepo>('music')).listRecent()
      return [...(now ? [now] : []), ...recent.filter((x) => x.id !== now?.id)].map(card)
    },
  }],
}
