// 音樂的資料：收藏、收藏夾、網易雲歌單、最近播放、播放清單、一起聽。都存在這台裝置上；要連網的部分在 sources/。
import { companionFor, getMe, meFor } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { newId } from '@/core/storage'
import { seedOf } from '../logic/covers'
import type { OpenList, Track, TrackList } from '../types'
import { playlistsOf } from './account'
import { addFile } from './files'
import type { MusicRepo } from './repo'
import { search } from './search'
import { login } from './settings'
import { source } from './sources'
import { FAVED, FILES, heard, lists, queues, replace, songs, together } from './tables'

const HEARD = 200
/** 一起聽過的歌，每位角色記最近這麼多首。 */
const HEARD_TOGETHER = 60
const own = (role?: TrackList['role']): boolean => role === 'liked' || role === 'created' || role === 'followed'

/** 不用另外存的兩個列表：收藏的歌、自己加的檔案。 */
async function builtin(id: typeof FAVED | typeof FILES): Promise<TrackList> {
  const rows = await songs(id).list()
  return { id, kind: id, name: i18n.global.t(`music.list.${id}`), count: rows.length, cover: rows[0]?.cover ?? (id === FAVED ? 0 : 3), pic: rows[0]?.pic }
}
/** 還沒存的歌單，看過的先留著，返回時不用再讀一次。 */
const looked = new Map<string, OpenList>()

async function readOnline(ref: string): Promise<OpenList> {
  const found = { ...await source().open(ref), saved: false }
  looked.set(ref, found)
  return found
}
async function saved(id: string): Promise<TrackList | undefined> {
  return id === FAVED || id === FILES ? builtin(id) : (await lists.list()).find((x) => x.id === id)
}
const edit = (id: string, change: (list: TrackList) => void): Promise<void> => lists.update((rows) => {
  const row = rows.find((x) => x.id === id)
  if (row) change(row)
})
/** 收藏夾的封面和數量跟著裡面的歌走。 */
async function recount(id: string): Promise<void> {
  if (id === FAVED || id === FILES) return
  const rows = await songs(id).list()
  await edit(id, (list) => { Object.assign(list, { count: rows.length, pic: rows[0]?.pic, cover: rows[0]?.cover ?? list.cover }) })
}

const listing: Pick<MusicRepo, 'lists' | 'open' | 'refresh' | 'keep' | 'create' | 'rename' | 'remove'> = {
  async lists() { return [await builtin(FAVED), await builtin(FILES), ...await lists.list()] },
  async open(id) {
    const list = await saved(id)
    if (!list) return looked.get(id) ?? readOnline(id)
    if (list.kind === 'netease' && !list.syncedAt) return listing.refresh(id)
    return { list, tracks: await songs(id).list(), saved: true }
  },
  async refresh(id) {
    const found = await readOnline(id)
    const old = await saved(id)
    if (!old) return found
    // 帳號的歌單記得是自己建的還是收藏的，名字和封面照最新的。
    const list: TrackList = { ...found.list, role: old.role, name: found.list.name || old.name, syncedAt: Date.now() }
    await songs(id).update((rows) => replace(rows, found.tracks))
    await edit(id, (row) => { Object.assign(row, list) })
    return { list, tracks: found.tracks, saved: true }
  },
  async keep({ list, tracks }) {
    const row: TrackList = { ...list, role: 'imported', syncedAt: Date.now() }
    await songs(row.id).update((rows) => replace(rows, tracks))
    await lists.update((rows) => replace(rows, [row, ...rows.filter((x) => x.id !== row.id)]))
    return row
  },
  async create(name, tracks = []) {
    const id = newId()
    const row: TrackList = { id, kind: 'mine', name: name.trim(), count: tracks.length, cover: tracks[0]?.cover ?? seedOf(id), pic: tracks[0]?.pic, createdAt: Date.now() }
    if (tracks.length) await songs(id).update((rows) => replace(rows, tracks))
    await lists.update((rows) => { rows.unshift(row) })
    return row
  },
  rename: (id, name) => edit(id, (list) => { list.name = name.trim() }),
  async remove(id) {
    await lists.update((rows) => replace(rows, rows.filter((x) => x.id !== id)))
    await songs(id).update((rows) => replace(rows, []))
  },
}

const account: Pick<MusicRepo, 'syncAccount' | 'forgetAccount'> = {
  async syncAccount() {
    const uid = login.value?.uid
    if (!uid) return
    const now = await playlistsOf(uid)
    if (login.value?.uid !== uid) return
    const before = await lists.list()
    const ids = new Set(now.map((x) => x.id))
    const gone = before.filter((x) => own(x.role) && !ids.has(x.id))
    await lists.update((rows) => {
      const old = new Map(rows.map((x) => [x.id, x]))
      // 歌的數量變了就當作沒讀過，下次打開重新讀。
      const fresh = now.map((x) => ({ ...x, syncedAt: old.get(x.id)?.count === x.count ? old.get(x.id)?.syncedAt : 0 }))
      replace(rows, [...rows.filter((x) => !own(x.role) && !ids.has(x.id)), ...fresh])
    })
    for (const x of gone) await songs(x.id).update((rows) => replace(rows, []))
  },
  async forgetAccount() {
    const mine = (await lists.list()).filter((x) => own(x.role))
    await lists.update((rows) => replace(rows, rows.filter((x) => !own(x.role))))
    for (const x of mine) await songs(x.id).update((rows) => replace(rows, []))
  },
}

const contents: Pick<MusicRepo, 'add' | 'take' | 'addFile' | 'removeFile'> = {
  async add(listId, track) {
    const added = await songs(listId).update((rows) => {
      if (rows.some((x) => x.id === track.id)) return false
      rows.unshift({ ...track })
      return true
    })
    if (added) await recount(listId)
    return added
  },
  async take(listId, trackId) {
    await songs(listId).update((rows) => replace(rows, rows.filter((x) => x.id !== trackId)))
    await recount(listId)
  },
  addFile,
  async removeFile(trackId) {
    const without = <T extends Track>(rows: T[]): void => replace(rows, rows.filter((x) => x.id !== trackId))
    for (const list of await listing.lists()) {
      if (!(await songs(list.id).list()).some((x) => x.id === trackId)) continue
      await songs(list.id).update(without)
      await recount(list.id)
    }
    await heard.update(without)
    await queues.update((rows) => { for (const q of rows) without(q.tracks) })
    await together.update((rows) => { for (const r of rows) without(r.tracks) })
  },
}

const history: Pick<MusicRepo, 'heard' | 'note' | 'clearHeard' | 'queue' | 'saveQueue' | 'together' | 'addTogether'> = {
  heard: () => heard.list(),
  note: (track) => heard.update((rows) => replace(rows, [{ ...track, at: Date.now() }, ...rows.filter((x) => x.id !== track.id)].slice(0, HEARD))),
  clearHeard: () => heard.update((rows) => replace(rows, [])),
  async queue() { return (await queues.list())[0] },
  saveQueue: (queue) => queues.update((rows) => replace(rows, [queue])),
  async together() {
    const partner = await companionFor('music')
    const record = (await together.list()).find((x) => x.id === partner?.id)
    return { partner, me: await meFor({ characterId: partner?.id }), minutes: Math.floor((record?.seconds ?? 0) / 60) }
  },
  addTogether: (characterId, seconds, track) => together.update((rows) => {
    const row = rows.find((x) => x.id === characterId) ?? rows[rows.push({ id: characterId, seconds: 0, tracks: [] }) - 1]
    row.seconds += seconds
    if (track && row.tracks[0]?.id !== track.id) row.tracks = [{ ...track }, ...row.tracks.filter((x) => x.id !== track.id)].slice(0, HEARD_TOGETHER)
  }),
}

const repo: MusicRepo = {
  search: (query, cat) => search(query, cat, listing.lists),
  async profile() {
    const [me, faves, times] = [await getMe(), await songs(FAVED).list(), await together.list()]
    const { name, pic } = login.value ?? {}
    return { name: name || (me?.name ?? ''), pic, avatarId: me?.avatarId, seed: me?.seed ?? 4, favCount: faves.length, togetherMinutes: Math.floor(times.reduce((n, x) => n + x.seconds, 0) / 60) }
  },
  ...listing, ...account, ...contents, ...history,
}

export default repo
