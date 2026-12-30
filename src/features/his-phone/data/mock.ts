import { collection } from '@/core/storage'
import { markFresh, putChat, putLock, putMemo, putShot, putVisit, sortMemos, type StoredMemo } from '../logic/merge'
import type { HisAppData, HisAppId, PhoneRow } from '../types'
import { lastFromYou, ourChat, yourPhotos } from './ours'
import type { HisPhoneRepo } from './repo'
import { sampleMemos, samplePhones } from './samples'

const memos = collection<StoredMemo>('his_phone_memos', sampleMemos(), () => undefined)
const phones = collection<PhoneRow>('his_phone_phones', samplePhones(), () => undefined)

const blank = (id: string): PhoneRow => ({ id, shots: [], visits: [], chats: [] })
const phone = async (id: string): Promise<PhoneRow> => (await phones.list()).find((p) => p.id === id) ?? blank(id)
function edit<R>(id: string, change: (row: PhoneRow) => R): Promise<R> {
  return phones.update((rows) => {
    let row = rows.find((p) => p.id === id)
    if (!row) rows.push(row = blank(id))
    return change(row)
  })
}
const memosOf = async (id: string): Promise<StoredMemo[]> => sortMemos((await memos.list()).filter((m) => m.characterId === id))
const newest = <T extends { at: number }>(list: T[]): T[] => list.sort((a, b) => b.at - a.at)

const LOADERS: { [K in HisAppId]: (id: string) => Promise<HisAppData[K]> } = {
  memo: memosOf,
  album: async (id) => newest([...await yourPhotos(id), ...(await phone(id)).shots]),
  // 和你的那段放最前面，像置頂。
  chats: async (id) => [...await ourChat(id), ...(await phone(id)).chats],
  browser: async (id) => (await phone(id)).visits,
}

const repo: HisPhoneRepo = {
  async lock(id) {
    const [{ lock }, notice] = await Promise.all([phone(id), lastFromYou(id)])
    return { ...(lock ? { lock } : {}), ...(notice ? { notice } : {}) }
  },
  async unlock(id, code) {
    const { lock } = await phone(id)
    return !lock || lock.code === code
  },
  setLock: (id, lock) => edit(id, (row) => putLock(row, lock)),
  app: (characterId, id) => LOADERS[id](characterId),
  contents: async (id) => ({ ...await phone(id), memos: await memosOf(id) }),
  async addMemo(id, title, body) {
    const changed = await memos.update((rows) => putMemo(rows, id, { title, body, at: Date.now() }))
    if (changed) await edit(id, (row) => markFresh(row, 'memo'))
    return changed
  },
  addShot: (id, what, note) => edit(id, (row) => {
    const added = putShot(row, { what, at: Date.now(), ...(note ? { note } : {}) })
    if (added) markFresh(row, 'album')
    return added
  }),
  async fill(id, news, now = Date.now()) {
    const wrote = await memos.update((rows) => news.memos.filter((m) => putMemo(rows, id, m)).length)
    await edit(id, (row) => {
      if (wrote) markFresh(row, 'memo')
      if (news.shots.filter((s) => putShot(row, s)).length) markFresh(row, 'album')
      if (news.visits.filter((v) => putVisit(row, v)).length) markFresh(row, 'browser')
      if (news.chats.filter((c) => putChat(row, c)).length) markFresh(row, 'chats')
      if (news.lock) putLock(row, news.lock)
      row.madeAt = now
    })
  },
  setEvery: (id, hours) => edit(id, (row) => { row.every = hours }),
  opened: (id) => edit(id, (row) => { row.peek = { at: Date.now(), apps: [] } }),
  looked: (id, app) => edit(id, (row) => {
    row.fresh = row.fresh?.filter((x) => x !== app)
    const { at = Date.now(), apps = [] } = row.peek ?? {}
    row.peek = { at, apps: [...new Set([...apps, app])] }
  }),
  async clear(id) {
    await memos.update((rows) => { for (const m of rows.filter((x) => x.characterId === id)) rows.splice(rows.indexOf(m), 1) })
    await phones.update((rows) => {
      const old = rows.find((p) => p.id === id)
      const at = old ? rows.indexOf(old) : rows.length
      rows.splice(at, 1, { ...blank(id), ...(old?.every === undefined ? {} : { every: old.every }) })
    })
  },
}

export default repo
