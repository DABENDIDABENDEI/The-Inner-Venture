// 空間的三張表和共用的讀寫：動態、路人、每個身分的主頁。寫入後都會發 space:changed，開著的畫面自己重讀。
import { emit } from '@/core/events'
import { getMe, listCharacters, listMe } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { collection, newId } from '@/core/storage'
import type { NewComment, NewPost, Passer, Someone, SpacePerson, StoredComment, StoredHome, StoredPost } from '../types'
import { HOMES, PEOPLE, POSTS } from './samples'

export const posts = collection<StoredPost>('space_posts', POSTS, (p) => p.images)
export const people = collection<Passer>('space_people', PEOPLE, () => undefined)
export const homes = collection<StoredHome>('space_homes', HOMES, (h) => h.coverId)
/** 響應式物件不能直接存。 */
export const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
export const changed = <T>(value: T): T => { emit('space:changed', undefined); return value }

export type WhoIs = (x: Someone) => SpacePerson | undefined
/** 角色卡刪掉以後，他留下的動態還在，只是認不出是誰。 */
export async function whoIs(): Promise<WhoIs> {
  const [cards, { items }, now, passers] = await Promise.all([listCharacters(), listMe(), getMe(), people.list()])
  return ({ author, characterId, personaId, passerId }) => {
    if (author === 'passer') return passers.find((p) => p.id === passerId)
    if (author === 'him') return cards.find((c) => c.id === characterId)
    const me = items.find((p) => p.id === personaId) ?? now
    return { name: me?.name ?? '', seed: me?.seed ?? 4, avatarId: me?.avatarId }
  }
}
export const nobody = (): SpacePerson => ({ name: i18n.global.t('space.someone'), seed: 1 })

export async function editPost<R>(id: string, change: (p: StoredPost) => R): Promise<R> {
  return changed(await posts.update((rows) => {
    const p = rows.find((x) => x.id === id)
    if (!p) throw new Error('not found')
    return change(p)
  }))
}
export async function editHome(id: string, change: (h: StoredHome) => void): Promise<void> {
  changed(await homes.update((rows) => {
    let home = rows.find((h) => h.id === id)
    if (!home) rows.push(home = { id, sign: '', cover: 0, visitors: 0, visits: [] })
    change(home)
  }))
}

const toComment = (c: NewComment): StoredComment => ({ ...plain(c), id: c.id ?? newId(), time: '', at: c.at ?? Date.now() })
export function toPost({ comments = [], ...input }: NewPost & { comments?: NewComment[] }): StoredPost {
  return { likes: 0, liked: false, ...plain(input), id: newId(), time: '', at: input.at ?? Date.now(), comments: comments.map(toComment) }
}
export const addComments = (id: string, list: NewComment[]): Promise<string[]> => editPost(id, (p) => {
  const rows = list.map(toComment)
  p.comments.push(...rows)
  return rows.map((c) => c.id)
})

const KEEP = 60
/** 路人的動態只留最近的；你按過喜歡、留過言，或關注的人發的都留著。沒人提到的路人也一起忘掉。 */
export async function tidy(): Promise<void> {
  const known = new Set((await people.list()).filter((p) => p.followed || p.blocked).map((p) => p.id))
  const kept = await posts.update((rows) => {
    const spare = rows.filter((p) => p.author === 'passer' && !p.liked && !known.has(p.passerId!) && !p.comments.some((c) => c.author === 'me'))
    const drop = new Set(spare.sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(KEEP))
    rows.splice(0, rows.length, ...rows.filter((p) => !drop.has(p)))
    return rows.flatMap((p) => [p, ...p.comments, ...(p.likers ?? [])]).map((x) => x.passerId)
  })
  const visited = (await homes.list()).flatMap((h) => h.visits.map((v) => v.passerId))
  const used = new Set([...kept, ...visited, ...known])
  await people.update((rows) => { rows.splice(0, rows.length, ...rows.filter((p) => used.has(p.id))) })
}
