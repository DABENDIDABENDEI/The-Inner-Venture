// 選人的清單：角色和身分都長這樣。搜尋、標籤、排序的規則寫在這裡，畫面在 ui 的 PersonFinder。
import { listCharacters } from './characters'
import { listMe } from './me'
import { talkTimes } from './recent'

export interface Person {
  id: string
  name: string
  seed: number
  avatarId?: string
  /** 名字下面那一句。 */
  note?: string
  tags?: string[]
  pinned?: boolean
  /** 加進來的時間、上次說話的時間。 */
  at?: number
  talkedAt?: number
}
export type PeopleSort = 'recent' | 'added' | 'name'
export const PEOPLE_SORTS: PeopleSort[] = ['recent', 'added', 'name']
/** 一個人最多幾個標籤。 */
export const MOST_TAGS = 12
/** 不是標籤的兩個分類：收藏的、還沒有標籤的。 */
export const PINNED = '#pinned'
export const UNTAGGED = '#none'

const NONE = new Map<string, number>()
/** 所有角色，附上上次聊天的時間。 */
export async function listPeople(): Promise<Person[]> {
  const [cards, times] = await Promise.all([listCharacters(), talkTimes().catch(() => NONE)])
  return cards.map(({ tagline, ...c }) => ({ ...c, note: tagline, talkedAt: times.get(c.id) }))
}

/** 你的所有身分，也附上上次用它聊天的時間。 */
export async function listMyselves(): Promise<Person[]> {
  const [{ items }, times] = await Promise.all([listMe(), talkTimes('personaId').catch(() => NONE)])
  return items.map(({ id, name, seed, avatarId, bio, tags, pinned, at }) => ({ id, name, seed, avatarId, note: bio, tags, pinned, at, talkedAt: times.get(id) }))
}

/** 有哪些標籤、各有幾位，多的在前。 */
export function countTags(people: Person[]): { tag: string; n: number }[] {
  const counts = new Map<string, number>()
  for (const p of people) for (const tag of new Set(p.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  return [...counts].map(([tag, n]) => ({ tag, n })).sort((a, b) => b.n - a.n)
}

const has = (p: Person, tag: string): boolean => (tag === PINNED ? !!p.pinned : tag === UNTAGGED ? !p.tags?.length : !!p.tags?.includes(tag))
const ORDER: Record<PeopleSort, (a: Person, b: Person) => number> = {
  recent: (a, b) => (b.talkedAt ?? 0) - (a.talkedAt ?? 0) || (b.at ?? 0) - (a.at ?? 0),
  added: (a, b) => (b.at ?? 0) - (a.at ?? 0),
  name: (a, b) => a.name.localeCompare(b.name, 'zh'),
}
/** 空白隔開的每個詞都要在名字、說明或標籤裡。收藏的永遠在前面。 */
export function findPeople<T extends Person>(people: T[], { query = '', tag = '', sort = 'recent' }: { query?: string; tag?: string; sort?: PeopleSort }): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return people
    .filter((p) => !tag || has(p, tag))
    .filter((p) => { const text = [p.name, p.note, ...(p.tags ?? [])].join('\n').toLowerCase(); return words.every((w) => text.includes(w)) })
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || ORDER[sort](a, b))
}

/** 把使用者打的一串字拆成標籤。 */
export function splitTags(s: string): string[] {
  return [...new Set(s.split(/[,，、;；#\s]+/).map((x) => x.trim()).filter(Boolean))].slice(0, MOST_TAGS)
}
/** 一次整理好幾位：加上、拿掉標籤，收藏。 */
export interface Filing { add?: string[]; drop?: string[]; pinned?: boolean }
export function refile<T extends Pick<Person, 'tags' | 'pinned'>>(p: T, { add = [], drop = [], pinned }: Filing): T {
  const tags = [...new Set([...(p.tags ?? []).filter((x) => !drop.includes(x)), ...add])].slice(0, MOST_TAGS)
  return { ...p, tags, ...(pinned === undefined ? {} : { pinned }) }
}
