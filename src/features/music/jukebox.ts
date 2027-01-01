// 讓別的功能放音樂：收藏的歌、最近播放、歌單和排行榜。
import { loadRepo, type Jukebox, type JukeboxList } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { MusicRepo } from './data/repo'
import { CHARTS } from './logic/charts'
import { coverOf, seedOf } from './logic/covers'
import { player, restore } from './player'
import { unlock } from './player/engine'
import { loading, playing, queue, track } from './player/state'
import { MusicError, type Track } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`music.${key}`, args)
const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
const HEARD = 'heard'
const SIZE = 44

async function lists(): Promise<JukeboxList[]> {
  const r = await repo()
  const [saved, heard] = await Promise.all([r.lists(), r.heard()])
  const recent = { id: HEARD, name: t('list.heard'), count: heard.length, cover: heard[0]?.cover ?? 1, pic: heard[0]?.pic }
  // 帳號的歌單還沒讀過歌曲時 count 可能是 0，照樣列出來。
  const mine = [...saved.filter((x) => x.role === 'liked'), ...saved.filter((x) => x.role !== 'liked'), recent].filter((x) => x.count || ('kind' in x && x.kind === 'netease'))
  return [
    ...mine.map((x) => ({ id: x.id, name: x.name, count: x.count, cover: coverOf(x, SIZE), group: 'mine' as const })),
    ...CHARTS.map((x) => ({ id: x.id, name: t(`chart.${x.name}`), count: 0, cover: coverOf({ cover: seedOf(x.id) }, SIZE), group: 'charts' as const })),
  ]
}
async function tracksOf(id: string): Promise<{ tracks: Track[]; name: string }> {
  if (id === HEARD) return { tracks: await (await repo()).heard(), name: t('list.heard') }
  const { list, tracks } = await (await repo()).open(id)
  return { tracks, name: list.name }
}
/** 最後一次選的才算：慢的歌單讀回來時可能已經換了。 */
let latest = 0
async function play(id: string): Promise<void> {
  const mine = ++latest
  unlock()
  try {
    await restore()
    const { tracks, name } = await tracksOf(id)
    if (mine !== latest) return
    if (!tracks.length) return showToast(t('emptyList'))
    const first = queue.value.mode === 'shuffle' ? tracks[Math.floor(Math.random() * tracks.length)] : tracks[0]
    player.playFrom(tracks, first.id, { id, name })
  } catch (err) {
    if (mine !== latest) return
    showToast(t(`error.${err instanceof MusicError ? err.code : 'data'}`), 'error')
  }
}
async function resume(id: string): Promise<void> {
  const mine = ++latest
  unlock()
  await restore()
  if (mine !== latest) return
  if (queue.value.from?.id !== id || !track.value) return play(id)
  if (!playing.value && !loading.value) player.toggle()
}

const jukebox: Jukebox = {
  song: () => (track.value ? { title: track.value.title, artist: track.value.artist, cover: coverOf(track.value, SIZE) } : undefined),
  playing: () => playing.value || loading.value,
  from: () => queue.value.from?.id,
  lists, play, resume,
  toggle: () => player.toggle(),
  pause: () => {
    latest += 1
    if (playing.value || loading.value) player.pause()
  },
  move: (by) => player.move(by),
  link: { feature: 'music', screen: 'library' },
}
void restore()
export default jukebox
