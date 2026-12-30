// 音樂和聊天：他知道你在聽什麼；可以把歌分享給他，也可以互相邀請一起聽。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { rememberCompanion } from '@/core/identity'
import { findSong } from './agent'
import type { MusicRepo } from './data/repo'
import { nowListening } from './composables/usePlayback'
import { session } from './player/together'
import { songCard } from './logic/songCard'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`music.links.${key}`, args)

export const chat: ChatExtension = {
  knows: [{
    id: 'listening', label: 'music.links.listening', short: 'music.links.listeningShort', icon: 'music', defaultOn: true,
    build: async ({ characterId }) => {
      const x = nowListening()
      if (!x) return ''
      const together = characterId && session.partner.value === characterId
      return t(together ? 'togetherText' : 'listeningText', { title: x.title, artist: x.artist, n: Math.floor(session.seconds.value / 60) })
    },
  }],
  invites: [{
    id: 'together', label: 'music.links.invite', icon: 'headphones', detail: 'music.links.songDetail',
    // 找得到那首歌，接受後就從那首開始播；找不到就把他寫的當成一句話。
    card: async ({ characterId }, detail) => {
      const song = detail ? await findSong(detail).catch(() => undefined) : undefined
      const base = song && songCard(song)
      return {
        title: t('invite'), ...(song ? { note: `《${song.title}》 ${song.artist}` } : detail ? { note: detail } : {}), text: t('invite') + (song ? `《${song.title}》` : ''),
        link: { feature: 'music', screen: 'player', query: { ...base?.link?.query, together: '1', ...(characterId ? { with: characterId } : {}) } },
      }
    },
    accept: async ({ characterId }) => { if (characterId) rememberCompanion('music', characterId) },
  }],
  now: [{
    id: 'together',
    build: async ({ characterId }) => {
      const x = nowListening()
      return x && session.partner.value === characterId ? { icon: 'headphones', text: t('bar', { title: x.title }), link: { feature: 'music', screen: 'player', query: { together: '1' } }, same: session.since() } : undefined
    },
  }],
  shares: [{
    id: 'song', label: 'music.links.song', icon: 'music',
    list: async () => {
      const now = nowListening()
      const recent = await (await loadRepo<MusicRepo>('music')).heard()
      return [...(now ? [now] : []), ...recent.filter((x) => x.id !== now?.id)].map(songCard)
    },
  }],
}
