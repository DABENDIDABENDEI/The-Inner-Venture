// 一首歌變成聊天裡的小卡，點開就播。卡片裡帶著播放需要的資料，不用先存進歌單。
import type { ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { Track } from '../types'

const FIELDS = ['title', 'artist', 'album', 'pic'] as const

export const songCard = (x: Track): ShareCard => ({
  title: x.title, note: x.artist, seed: x.cover, src: x.pic, text: i18n.global.t('music.links.shareText', { title: x.title, artist: x.artist }),
  link: { feature: 'music', screen: 'player', query: { song: x.id, cover: String(x.cover), seconds: String(x.duration), ...Object.fromEntries(FIELDS.flatMap((k) => (x[k] ? [[k, x[k]]] : []))) } },
})
/** 網址裡的歌。 */
export function readSong(query: Record<string, unknown>): Track | undefined {
  const text = (k: string): string => (typeof query[k] === 'string' ? query[k] : '')
  if (!/^[nf]:/.test(text('song')) || !text('title')) return
  const pic = /^https:\/\//.test(text('pic')) ? text('pic') : undefined
  return { id: text('song'), title: text('title'), artist: text('artist'), duration: Number(text('seconds')) || 0, cover: Number(text('cover')) || 0, ...(text('album') ? { album: text('album') } : {}), ...(pic ? { pic } : {}) }
}
