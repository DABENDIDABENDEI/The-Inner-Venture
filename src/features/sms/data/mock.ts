// 短信列一個集合，每段的內容各自一個集合，傳很久也只讀寫自己那一段。
import { emit } from '@/core/events'
import { isUsable } from '@/core/feature'
import { listCharacters } from '@/core/identity'
import { collection, newId } from '@/core/storage'
import type { SmsMessage, SmsThread } from '../types'
import type { SmsRepo } from './repo'
import { LOGS, PEOPLE, UNREAD } from './samples'
import { faceOf, senderOf } from './senders'

/** sample：還沒動過的範例。 */
type Row = Omit<SmsThread, 'avatarId' | 'notice' | 'app'> & { sample?: boolean }

const lastOf = (rows: SmsMessage[]): SmsMessage | undefined => rows.filter((m) => m.from !== 'event').at(-1)
const blank = ({ id, name, seed }: Pick<Row, 'id' | 'name' | 'seed'>): Row =>
  ({ id, name, seed, last: '', at: Date.now(), unread: 0, held: 0, alone: 0 })
const threads = collection<Row>('sms_threads', PEOPLE.map((p) => {
  const m = lastOf(LOGS[p.id])!
  return { ...blank(p), last: m.text, at: m.at, unread: UNREAD[p.id] ?? 0, sample: true }
}), () => undefined)
const log = (id: string) => collection<SmsMessage>(`sms_messages:${id}`, LOGS[id] ?? [], () => undefined)
const changed = (id?: string): void => emit('sms:changed', { id })

const withFace = ({ sample: _, ...row }: Row, cards: Parameters<typeof faceOf>[1]): SmsThread => ({ ...row, ...faceOf(row, cards) })

/** 改這個號碼的設定；第一次用到的先建一列。 */
async function patch(id: string, change: (row: Row) => void): Promise<SmsThread> {
  const cards = await listCharacters()
  const row = await threads.update((rows) => {
    let found = rows.find((r) => r.id === id)
    if (!found) {
      const sender = senderOf(id, cards)
      if (!sender) throw new Error('Unknown character')
      rows.push(found = blank(sender))
    }
    delete found.sample
    change(found)
    return { ...found }
  })
  changed(id)
  return withFace(row, cards)
}
/** 改短信內容，列表上的最後一則跟著更新。 */
async function edit(id: string, change: (rows: SmsMessage[]) => void, also: (row: Row) => void = () => {}): Promise<SmsThread> {
  const { last, held } = await log(id).update((rows) => {
    change(rows)
    return { last: lastOf(rows), held: rows.filter((m) => m.held).map((m) => m.at) }
  })
  return patch(id, (row) => {
    row.last = last?.text ?? ''
    row.at = last?.at ?? row.at
    also(row)
    row.held = held.filter((at) => row.blockedAt && at >= row.blockedAt).length
  })
}
const drop = (rows: SmsMessage[], ids: string[]): void => { rows.splice(0, rows.length, ...rows.filter((m) => !ids.includes(m.id))) }

const repo: SmsRepo = {
  async listThreads() {
    const [rows, cards] = await Promise.all([threads.list(), listCharacters()])
    const gone = (r: Row): boolean => !!r.sample && isUsable('character') && !cards.some((c) => c.id === r.id)
    return rows.filter((r) => !gone(r)).map((r) => withFace(r, cards)).sort((a, b) => b.at - a.at)
  },
  async getThread(id) {
    const [rows, cards, messages] = await Promise.all([threads.list(), listCharacters(), log(id).list()])
    const card = cards.find((c) => c.id === id)
    const row = rows.find((r) => r.id === id) ?? (card && blank(card))
    return row && { thread: withFace(row, cards), messages }
  },
  async add(id, messages, { replace = [], away = false, alone = false } = {}) {
    const held = !!(await threads.list()).find((r) => r.id === id)?.blockedAt
    const theirs = messages.some((m) => m.from === 'them')
    const turn = newId()
    return edit(id, (rows) => {
      drop(rows, replace)
      // 回了，代表前面的都看過了；自己想到要發的不算。
      if (theirs && !alone) for (const m of rows) if (m.from === 'me') m.state = 'read'
      rows.push(...messages.map(({ from, text, did }): SmsMessage => ({
        id: newId(), from, text, at: Date.now(), ...(did?.length ? { did } : {}), ...(from === 'me' ? { state: 'sent' } : from === 'them' ? { turn, ...(held ? { held } : {}) } : {}),
      })))
    }, (row) => {
      if (!theirs) { row.alone = 0; return }
      if (alone) row.alone += 1
      if (away && !held) row.unread += messages.length
    })
  },
  async removeMessages(id, ids) { await edit(id, (rows) => drop(rows, ids)) },
  async markRead(id) {
    if ((await threads.list()).find((r) => r.id === id)?.unread) await patch(id, (row) => { row.unread = 0 })
  },
  async markAllRead() {
    await threads.update((rows) => { for (const r of rows) r.unread = 0 })
    changed()
  },
  async setBlocked(id, on) {
    if (!!(await threads.list()).find((r) => r.id === id)?.blockedAt === on) return
    const at = Date.now()
    await edit(id, (rows) => { rows.push({ id: newId(), from: 'event', text: on ? 'blocked' : 'unblocked', at }) }, (row) => {
      if (on) row.blockedAt = at
      else delete row.blockedAt
      Object.assign(row, { unread: 0, alone: 0 })
    })
  },
  async setEvery(id, hours) { await patch(id, (row) => { row.every = hours; row.alone = 0 }) },
  async clear(id) { await edit(id, (rows) => { rows.length = 0 }, (row) => { Object.assign(row, { unread: 0, every: 0, alone: 0 }) }) },
  async removeWith(characterId) {
    await log(characterId).update((rows) => { rows.length = 0 })
    await threads.update((rows) => { rows.splice(0, rows.length, ...rows.filter((r) => r.id !== characterId)) })
    changed(characterId)
  },
}

export default repo
