// 對話列一個集合，每段對話的訊息各自一個集合，聊很久也只讀寫自己那一段。
import { emit } from '@/core/events'
import { callMe, getMe, listCharacters, resolveIdentity } from '@/core/identity'
import { fillNames } from '@/core/prompt'
import { collection, newId } from '@/core/storage'
import type { ChatRepo } from './repo'
import type { ChatContact, ChatLast, ChatMessage } from '../types'
import { CONTACTS, LOGS, UNREAD } from './samples'

interface Row { contact: ChatContact; unread: number; last?: ChatLast }

const lastOf = (rows: ChatMessage[]): ChatLast | undefined => {
  const m = rows.at(-1)
  return m && { text: m.text || m.share?.title || m.did?.at(-1) || '', at: m.at, ...(m.imageId ? { image: true } : {}) }
}
/** 畫面傳來的可能是 Vue 的響應物件，資料庫存不了，先變回普通資料。 */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const threads = collection<Row>('chat_threads', CONTACTS.map((contact) => ({ contact, unread: UNREAD[contact.id] ?? 0, last: lastOf(LOGS[contact.id]) })), () => undefined)
const log = (id: string) => collection<ChatMessage>(`chat_messages:${id}`, LOGS[id] ?? [], (m) => m.imageId)
const changed = (chatId: string): void => emit('chat:changed', { chatId })

async function patchRow(id: string, change: (row: Row) => void): Promise<void> {
  await threads.update((rows) => {
    const row = rows.find((r) => r.contact.id === id)
    if (row) change(row)
  })
  changed(id)
}
/** 改訊息，並讓列表上的最後一則跟著更新。 */
async function editLog<R>(id: string, change: (rows: ChatMessage[]) => R, unread = 0): Promise<R> {
  const { result, last } = await log(id).update((rows) => ({ result: change(rows), last: lastOf(rows) }))
  await patchRow(id, (row) => {
    row.last = last
    row.unread += unread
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
    await log(id).update((rows) => { rows.length = 0 })
    changed(id)
  }
}

async function fillGreeting(characterId: string | undefined, greeting: string, personaId?: string): Promise<string> {
  const [chars, me] = await Promise.all([listCharacters(), getMe(personaId)])
  return fillNames(greeting, { char: chars.find((c) => c.id === characterId)?.name ?? '', user: callMe(me) }).trim()
}

const repo: ChatRepo = {
  // 名字、顏色、頭像只在讀出時照角色卡換上，不寫回資料庫。
  async listThreads() {
    const [rows, chars] = await Promise.all([threads.list(), listCharacters()])
    return rows.map((r) => ({ ...r, contact: resolveIdentity(r.contact, chars) }))
      .sort((a, b) => Number(!!b.contact.pinned) - Number(!!a.contact.pinned) || (b.last?.at ?? 0) - (a.last?.at ?? 0))
  },
  async getThread(id) {
    const [rows, chars, messages] = await Promise.all([threads.list(), listCharacters(), log(id).list()])
    const row = rows.find((r) => r.contact.id === id)
    return row && { contact: resolveIdentity(row.contact, chars), messages }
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
    const text = await fillGreeting(characterId, greeting ?? '')
    const messages: ChatMessage[] = text ? [{ id: newId(), from: 'them', text, at: Date.now() }] : []
    await log(id).update((rows) => { rows.push(...messages) })
    await threads.update((rows) => {
      rows.unshift({ contact: { id, name: card.name, seed: card.seed, status: '', characterId }, unread: 0, last: lastOf(messages) })
    })
    changed(id)
    return id
  },
  update: (id, patch) => patchRow(id, (row) => { Object.assign(row.contact, plain(patch)) }),
  remove: (id) => removeRows((c) => c.id === id),
  removeWith: (characterId) => removeRows((c) => c.characterId === characterId),
  clear: (id) => editLog(id, (rows) => { rows.length = 0 }),
  add(id, messages, { replace = [], unread = 0 } = {}) {
    const fresh: ChatMessage[] = plain(messages).map((m) => ({ ...m, id: newId(), at: Date.now() }))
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
    const text = await fillGreeting(contact?.characterId, greeting, contact?.personaId)
    await editLog(id, (rows) => { if (rows.length === 1 && rows[0].from === 'them') rows[0].text = text })
  },
  editMessage: (id, messageId, text) => editLog(id, (rows) => {
    const m = rows.find((x) => x.id === messageId)
    if (m) m.text = text
  }),
  removeMessages: (id, ids) => editLog(id, (rows) => drop(rows, ids)),
  async markRead(id) {
    const row = (await threads.list()).find((r) => r.contact.id === id)
    if (row?.unread) await patchRow(id, (r) => { r.unread = 0 })
  },
}

export default repo
