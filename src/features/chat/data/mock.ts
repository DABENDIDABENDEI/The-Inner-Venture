// 對話列一個集合，每段對話的訊息各自一個集合，聊很久也只讀寫自己那一段。
import { emit } from '@/core/events'
import type { CardRef } from '@/core/feature'
import { callMe, listCharacters, meFor, resolveIdentity, type CharacterSummary } from '@/core/identity'
import { cardTag } from '@/core/links'
import { fillNames } from '@/core/prompt'
import { collection, newId } from '@/core/storage'
import { secondsOf } from '@/core/voice'
import type { ChatRepo } from './repo'
import type { ChatContact, ChatLast, ChatMessage } from '../types'
import { isBlocked } from '../logic/block'
import { greetingsOf } from '../logic/cards'
import { resolveGroup } from '../logic/group'
import { groupRepo } from './groups'
import { dropLook } from './looks'
import { CONTACTS, joinClub, LOGS, UNREAD } from './samples'

interface Row { contact: ChatContact; unread: number; last?: ChatLast }

const lastOf = (rows: ChatMessage[]): ChatLast | undefined => {
  const m = rows.at(-1)
  return m && { text: m.text || cardTag(m.share) || m.share?.title || m.did?.at(-1) || '', at: m.at, ...(m.sticker ? { sticker: m.sticker.name } : m.imageId ? { image: true } : {}), ...(m.voice ? { voice: true } : {}), ...(m.call ? { call: true } : {}), ...(m.who ? { who: m.who } : {}), ...(m.event ? { event: m.event } : {}) }
}
/** 畫面傳來的可能是 Vue 的響應物件，資料庫存不了，先變回普通資料。 */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const stored = collection<Row>('chat_threads', CONTACTS.map((contact) => ({ contact, unread: UNREAD[contact.id] ?? 0, last: lastOf(LOGS[contact.id]) })), (row) => row.contact.portraitId)
/** 範例的讀書會以前只有名字，讀出來時補上成員。 */
const withClub = (rows: Row[]): Row[] => { for (const { contact } of rows) joinClub(contact); return rows }
const threads = { list: async () => withClub(await stored.list()), update: <R>(run: (rows: Row[]) => R): Promise<R> => stored.update((rows) => run(withClub(rows))) }
/** 名字、顏色、頭像只在讀出時照角色卡換上，不寫回資料庫。 */
const dressed = (contact: ChatContact, chars: CharacterSummary[]): ChatContact => (contact.members ? resolveGroup(contact, chars) : resolveIdentity(contact, chars))
const log = (id: string) => collection<ChatMessage>(`chat_messages:${id}`, LOGS[id] ?? [], (m) => [m.imageId, m.voice?.clip])
const changed = (chatId: string): void => emit('chat:changed', { chatId })

/** 這些訊息裡由功能自己畫的卡片。不見了要跟那個功能說一聲，沒拆的紅包才會收回。 */
const refsIn = (rows: ChatMessage[]): CardRef[] => rows.flatMap((m) => (m.share?.view ? [m.share.view] : []))
function tellDropped(before: CardRef[], after: CardRef[]): void {
  const refs = before.filter((b) => !after.some((a) => a.key === b.key && a.ref === b.ref))
  if (refs.length) emit('chat:dropped', { refs })
}

async function patchRow(id: string, change: (row: Row) => void): Promise<void> {
  await threads.update((rows) => {
    const row = rows.find((r) => r.contact.id === id)
    if (row) change(row)
  })
  changed(id)
}
/** 改訊息，並讓列表上的最後一則跟著更新。 */
async function editLog<R>(id: string, change: (rows: ChatMessage[]) => R, unread = 0): Promise<R> {
  const { result, last, first, refs } = await log(id).update((rows) => {
    const before = rows[0]?.at
    const refs = refsIn(rows)
    const result = change(rows)
    return { result, last: lastOf(rows), first: before ?? rows[0]?.at, refs: [refs, refsIn(rows)] as const }
  })
  tellDropped(...refs)
  await patchRow(id, (row) => {
    row.last = last
    row.unread += unread
    if (first) row.contact.since ??= first
  })
  return result
}
function drop(rows: ChatMessage[], ids: string[]): void {
  rows.splice(0, rows.length, ...rows.filter((m) => !ids.includes(m.id)))
}
async function removeRows(match: (c: ChatContact) => boolean): Promise<void> {
  const ids = await threads.update((rows) => {
    const gone = rows.filter((r) => match(r.contact)).map((r) => r.contact.id)
    rows.splice(0, rows.length, ...rows.filter((r) => !gone.includes(r.contact.id)))
    return gone
  })
  // 清空訊息，附的圖片才會一起釋放。
  for (const id of ids) {
    tellDropped(await log(id).update((rows) => { const refs = refsIn(rows); rows.length = 0; return refs }), [])
    await dropLook(id)
    changed(id)
  }
}

/** 真的開始聊了，就記下你是誰。 */
async function rememberMe(id: string): Promise<void> {
  const contact = (await threads.list()).find((r) => r.contact.id === id)?.contact
  if (!contact || contact.personaId) return
  const me = await meFor(contact)
  if (me) await patchRow(id, (row) => { row.contact.personaId ||= me.id })
}
type Who = Pick<ChatContact, 'characterId' | 'personaId'>
async function fillGreeting(who: Who, greeting: string): Promise<string> {
  const { characterId } = who
  const [chars, me] = await Promise.all([listCharacters(), meFor(who)])
  return fillNames(greeting, { char: chars.find((c) => c.id === characterId)?.name ?? '', user: callMe(me) }).trim()
}
/** 現在顯示的是哪一句開場白，換成新身分的叫法。已經開始聊或改寫過就不動。 */
async function renamed(contact: Who, messages: ChatMessage[], personaId: string): Promise<string | undefined> {
  if (messages.length !== 1 || messages[0].from !== 'them') return
  for (const raw of await greetingsOf(contact.characterId)) {
    if (await fillGreeting(contact, raw) === messages[0].text) return fillGreeting({ ...contact, personaId }, raw)
  }
}

const groups = groupRepo({
  rows: () => threads.list(),
  get: (id) => repo.getThread(id),
  patch: (id, change) => patchRow(id, (row) => change(row.contact)),
  insert: (contact) => threads.update((rows) => { rows.unshift({ contact, unread: 0 }) }),
  post: (id, messages) => repo.add(id, messages),
})

const repo: ChatRepo = {
  ...groups,
  async listThreads() {
    const [rows, chars] = await Promise.all([threads.list(), listCharacters()])
    return rows.map((r) => ({ ...r, contact: dressed(r.contact, chars) }))
      .sort((a, b) => Number(!!b.contact.pinned) - Number(!!a.contact.pinned) || (b.last?.at ?? 0) - (a.last?.at ?? 0))
  },
  async getThread(id) {
    const [rows, chars, messages] = await Promise.all([threads.list(), listCharacters(), log(id).list()])
    const row = rows.find((r) => r.contact.id === id)
    return row && { contact: dressed(row.contact, chars), messages }
  },
  async latestWith(characterId) {
    const rows = (await threads.list()).filter((r) => r.contact.characterId === characterId)
    const row = rows.sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0))[0]
    return row && repo.getThread(row.contact.id)
  },
  async create({ characterId, greeting }) {
    const card = (await listCharacters()).find((c) => c.id === characterId)
    if (!card) throw new Error('Unknown character')
    const id = newId()
    // 沿用上次和他聊天時的身分；第一次聊就用現在的我。
    const personaId = (await meFor({ characterId }))?.id
    const text = await fillGreeting({ characterId, personaId }, greeting ?? '')
    const messages: ChatMessage[] = text ? [{ id: newId(), from: 'them', text, at: Date.now() }] : []
    await log(id).update((rows) => { rows.push(...messages) })
    await threads.update((rows) => {
      const block = rows.find((r) => r.contact.characterId === characterId && r.contact.block)?.contact.block
      rows.unshift({ contact: { id, name: card.name, seed: card.seed, status: '', characterId, personaId, block }, unread: 0, last: lastOf(messages) })
    })
    changed(id)
    return id
  },
  update: (id, patch) => patchRow(id, (row) => { Object.assign(row.contact, plain(patch)) }),
  change: (id, run) => patchRow(id, (row) => { Object.assign(row.contact, plain(run(row.contact))) }),
  getContact: async (id) => (await threads.list()).find((r) => r.contact.id === id)?.contact,
  async shareTo(characterId, card) {
    const id = (await repo.latestWith(characterId))?.contact.id ?? await repo.create({ characterId, greeting: (await greetingsOf(characterId))[0] })
    await repo.add(id, [{ from: 'me', state: 'sent', text: '', share: card }])
    return id
  },
  async switchMe(id, personaId) {
    const thread = await repo.getThread(id)
    if (!thread) return
    const text = await renamed(thread.contact, thread.messages, personaId)
    await patchRow(id, (row) => { row.contact.personaId = personaId })
    if (text) await editLog(id, (rows) => { rows[0].text = text })
  },
  async setBlocked(characterId, on) {
    const now = Date.now()
    const ids = await threads.update((rows) => rows.map((r) => r.contact).filter((c) => c.characterId === characterId && isBlocked(c) !== on).map((c) => {
      c.block = on ? { at: now } : { at: c.block!.at, until: now }
      return c.id
    }))
    ids.forEach(changed)
    if (ids.length) emit('chat:blocked', { characterId, on })
  },
  remove: (id) => removeRows((c) => c.id === id),
  async removeWith(characterId) {
    await removeRows((c) => c.characterId === characterId)
    // 只剩他一個人的群也一起刪。
    await removeRows((c) => c.members?.length === 1 && c.members[0].id === characterId)
    for (const { contact: { id, members } } of await threads.list()) if (members?.some((m) => m.id === characterId)) await groups.seat(id, members.map((m) => m.id).filter((x) => x !== characterId))
  },
  clear: (id) => editLog(id, (rows) => { rows.length = 0 }),
  async add(id, messages, { replace = [], unread = 0 } = {}) {
    const fresh: ChatMessage[] = plain(messages).map((m) => ({ ...m, id: newId(), at: Date.now() }))
    await rememberMe(id)
    return editLog(id, (rows) => {
      drop(rows, replace)
      // 他回了，代表前面的都看過了。
      if (fresh.some((m) => m.from === 'them')) for (const m of rows) if (m.from === 'me') m.state = 'read'
      rows.push(...fresh)
      return fresh
    }, unread)
  },
  async setGreeting(id, greeting) {
    const contact = (await threads.list()).find((r) => r.contact.id === id)?.contact
    const text = contact ? await fillGreeting(contact, greeting) : greeting
    await editLog(id, (rows) => { if (rows.length === 1 && rows[0].from === 'them') rows[0].text = text })
  },
  editMessage: (id, messageId, text) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (!m) return
    m.text = text
    // 改了他說的內容，長度也跟著變。
    if (m.voice && !m.voice.clip) m.voice.seconds = secondsOf(text)
  }),
  respond: (id, messageId, state, event) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (!m?.share?.invite || m.share.invite.state) return
    m.share.invite.state = state
    if (m.from === 'me') return
    rows.push({ id: newId(), at: Date.now(), from: 'me', state: 'sent', text: '', event: { kind: state === 'yes' ? 'accept' : 'decline', by: 'me', ...event } })
  }),
  markKept: (id, messageId, kept) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (m) m.kept = kept
  }),
  star: (id, messageId, by, on) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (!m) return
    const others = (m.stars ?? []).filter((s) => s.by !== by)
    m.stars = on ? [...others, { by, at: Date.now() }] : others
  }),
  heard: (id, messageId) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (m?.voice) m.voice.heard = true
  }),
  removeMessages: (id, ids) => editLog(id, (rows) => drop(rows, ids)),
  async markRead(id) {
    const row = (await threads.list()).find((r) => r.contact.id === id)
    if (row?.unread) await patchRow(id, (r) => { r.unread = 0 })
  },
}

export default repo
