// Agent 模式的音樂工具：找歌、看你最近聽什麼、傳一首歌給你、照你們說的建一個收藏夾。不會碰網易雲帳號裡的東西。
import { loadRepo, type ToolContext, type ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { MusicRepo } from './data/repo'
import { songCard } from './logic/songCard'
import type { Track } from './types'

const MOST = 20
/** 一個歌單最多幾首。公開音源一次只接一個搜尋，五分鐘最多 50 次。 */
const SONGS = 12
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`music.agentTools.${key}`, args)
const repo = (): Promise<MusicRepo> => loadRepo<MusicRepo>('music')
const line = (x: Track): string => `${x.title} - ${x.artist}`
const plain = (s: string): string => s.toLowerCase().replace(/[\s()（）《》「」'’·.,，。!！?？-]/g, '')

/** 「歌名 - 歌手」：歌名對得上的優先，再看歌手；都沒有就是沒找到，不拿別首頂替。 */
export function pickSong(rows: Track[], want: string): Track | undefined {
  const [title, artist = ''] = want.replace(/[《》]/g, '').split(/\s+[-–—]\s+/).map(plain)
  const near = rows.filter((x) => plain(x.title).includes(title) || title.includes(plain(x.title)))
  return near.find((x) => artist && plain(x.artist).includes(artist)) ?? (artist ? undefined : near[0]) ?? near.find((x) => plain(x.title) === title)
}
export async function findSong(want: string): Promise<Track | undefined> {
  return pickSong((await (await repo()).search(want.replace(/[《》]/g, '').replace(/\s+[-–—]\s+/, ' '), 'songs')).tracks, want)
}
/** 一首一首找：同時找好幾首，前面的會被後面的擠掉。 */
async function findAll(wants: string[], { signal, progress }: ToolContext): Promise<{ found: Track[]; lost: string[] }> {
  const found: Track[] = []
  const lost: string[] = []
  for (const [i, want] of wants.entries()) {
    if (signal.aborted) break
    progress(`${i + 1} / ${wants.length}`)
    const x = await findSong(want).catch(() => undefined)
    if (!x) lost.push(want)
    else if (!found.some((f) => f.id === x.id)) found.push(x)
  }
  return { found, lost }
}

export const tools: ToolDef[] = [
  {
    name: 'music_find', label: 'music.agentTools.find', icon: 'search', guide: 'music.agentTools.findGuide', kind: 'read', input: ['word'], defaultPermission: 'allow',
    run: async ({ word }) => {
      const rows = (await (await repo()).search(word, 'songs')).tracks.slice(0, 10)
      return { text: rows.map(line).join('\n'), brief: t('findBrief', { word, n: rows.length }) }
    },
  },
  {
    name: 'music_heard', label: 'music.agentTools.heard', icon: 'headphones', guide: 'music.agentTools.heardGuide', kind: 'read', input: [], about: 'listening', defaultPermission: 'allow',
    run: async () => {
      const rows = (await (await repo()).heard()).slice(0, MOST)
      return { text: rows.map(line).join('\n'), brief: t('heardBrief', { n: rows.length }) }
    },
  },
  {
    name: 'music_send', label: 'music.agentTools.send', icon: 'music', guide: 'music.agentTools.sendGuide', kind: 'read', input: ['song'], defaultPermission: 'allow',
    run: async ({ song }, { post }) => {
      const x = await findSong(song)
      if (!x) return t('lost', { list: song })
      post?.({ share: songCard(x) })
      return { text: t('sent', { song: line(x) }), brief: `《${x.title}》` }
    },
  },
  {
    name: 'music_list', label: 'music.agentTools.list', icon: 'list-add', guide: 'music.agentTools.listGuide', kind: 'write', input: ['name', 'songs'], defaultPermission: 'allow', seconds: 120,
    run: async ({ name, songs }, ctx) => {
      const wants = songs.split(/\n|；|;/).map((s) => s.replace(/^\s*(?:[-*•]|\d+[.、)])\s*/, '').trim()).filter(Boolean).slice(0, SONGS)
      const { found, lost } = await findAll(wants, ctx)
      if (!found.length) return t('lost', { list: wants.join('、') })
      const list = await (await repo()).create(name.slice(0, 30), found)
      const brief = t('listBrief', { name: list.name, n: found.length })
      ctx.post?.({ share: { title: list.name, note: found.slice(0, 3).map((x) => x.title).join('、'), seed: found[0].cover, src: found[0].pic, text: `[${brief}]`, link: { feature: 'music', screen: 'collection', query: { id: list.id } } } })
      return { text: [t('made', { name: list.name, list: found.map(line).join('、') }), lost.length ? t('lost', { list: lost.join('、') }) : ''].filter(Boolean).join('\n'), brief }
    },
  },
]
