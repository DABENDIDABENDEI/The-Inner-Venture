import { getMe } from '@/core/identity'
import { newId } from '@/core/storage'
import type { Someone, SpacePerson } from '../types'
import type { SpaceRepo } from './repo'
import { addComments, changed, editHome, editPost, homes, nobody, people, plain, posts, tidy, toPost, whoIs } from './store'

const VISITS = 40
const seedOf = (name: string): number => [...name].reduce((n, ch) => (n * 31 + ch.codePointAt(0)!) % 9973, 7)

const repo: SpaceRepo = {
  async home() {
    const [me, rows, who] = await Promise.all([getMe(), homes.list(), whoIs()])
    const id = me?.id ?? ''
    const { sign = '', cover = 0, coverId, visitors = 0, visits = [] } = rows.find((h) => h.id === id) ?? {}
    // 認不出來的（刪掉的角色、忘掉的路人）就不列。
    const seen = visits.flatMap((v) => { const person = who(v); return person ? [{ ...v, who: person }] : [] })
    return { id, sign, cover, coverId, visitors: visitors + visits.length, visits: seen.sort((a, b) => b.at - a.at), me: { id, name: me?.name ?? '', seed: me?.seed ?? 4, avatarId: me?.avatarId } }
  },
  async saveHome(patch) { await editHome((await getMe())?.id ?? '', (h) => { Object.assign(h, plain(patch)); if ('coverId' in patch && !patch.coverId) delete h.coverId }) },
  async feed() {
    const [rows, who, passers] = await Promise.all([posts.list(), whoIs(), people.list()])
    const blocked = new Set(passers.filter((p) => p.blocked).map((p) => p.id))
    const ok = (x: { passerId?: string }): boolean => !x.passerId || !blocked.has(x.passerId)
    const named = <T extends Someone>(x: T): T & { who: SpacePerson } => ({ ...x, who: who(x) ?? nobody() })
    return rows.filter(ok).map((p) => ({ ...named(p), likers: p.likers?.filter(ok).map(named), comments: p.comments.filter(ok).map(named) }))
  },
  async get(id) { return (await repo.feed()).find((p) => p.id === id) },
  async passers() { return (await people.list()).filter((p) => !p.blocked) },
  async add(list) {
    const rows = list.map(toPost)
    return changed(await posts.update((all) => { all.unshift(...rows); return rows.map((p) => p.id) }))
  },
  comment: addComments,
  removeComment: (id, commentId) => editPost(id, (p) => { p.comments = p.comments.filter((c) => c.id !== commentId) }),
  toggleLike: (id) => editPost(id, (p) => {
    p.liked = !p.liked
    p.likes += p.liked ? 1 : -1
  }),
  cheer: (id, by, crowd = 0) => editPost(id, (p) => {
    const key = (x: { characterId?: string; passerId?: string }): string | undefined => x.characterId ?? x.passerId
    const had = new Set((p.likers ?? []).map(key))
    const fresh = by.filter((x) => !had.has(key(x)))
    p.likers = [...plain(fresh), ...(p.likers ?? [])].slice(0, 12)
    p.likes += fresh.length
    if (crowd) p.crowd = { n: (p.crowd?.n ?? 0) + crowd, from: p.crowd?.from ?? Date.now(), over: 90 * 60_000 }
  }),
  togglePin: (id) => editPost(id, (p) => { p.pinned = !p.pinned }),
  async remove(id) { changed(await posts.update((rows) => { rows.splice(0, rows.length, ...rows.filter((p) => p.id !== id)) })) },
  meet: (list) => people.update((rows) => list.flatMap(({ name, bio = '' }) => {
    let p = rows.find((x) => x.name === name)
    if (!p) rows.push(p = { id: newId(), name, bio, seed: seedOf(name) })
    p.bio ||= bio
    return p.blocked ? [] : [{ ...p }]
  })),
  async follow(id, on) { changed(await people.update((rows) => { const p = rows.find((x) => x.id === id); if (p) p.followed = on })) },
  async block(id) { changed(await people.update((rows) => { const p = rows.find((x) => x.id === id); if (p) { p.blocked = true; p.followed = false } })) },
  visit: (personaId, visits) => editHome(personaId, (h) => {
    h.visits = [...plain(visits), ...h.visits].sort((a, b) => b.at - a.at)
    h.visitors += Math.max(0, h.visits.length - VISITS)
    h.visits.length = Math.min(h.visits.length, VISITS)
  }),
  tidy,
}

export default repo
