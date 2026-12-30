import { collection } from '@/core/storage'
import { markFresh, putBill, putCall, putChat, putDraft, putLock, putLook, putMemo, putShot, putSong, putVisit, sortMemos, type StoredMemo } from '../logic/merge'
import type { HisAppData, HisAppId, Notice, PhoneNews, PhoneRow } from '../types'
import { noticesFrom, ourCalls, ourChat, ourGroups, ourKept, ourMoney, ourNotes, settle, sinceDay, yourPhotos } from './ours'
import type { HisPhoneRepo } from './repo'
import { sampleMemos, samplePhones } from './samples'

const memos = collection<StoredMemo>('his_phone_memos', sampleMemos(), () => undefined)
const phones = collection<PhoneRow>('his_phone_phones', samplePhones(), (row) => row.look?.assetId)

const blank = (id: string): PhoneRow => ({ id, shots: [], visits: [], songs: [], bills: [], calls: [], chats: [] })
/** 早一點的版本存的沒有音樂、帳單和通話，補上空的。 */
const phone = async (id: string): Promise<PhoneRow> => ({ ...blank(id), ...(await phones.list()).find((p) => p.id === id) })
function edit<R>(id: string, change: (row: PhoneRow) => R): Promise<R> {
  return phones.update((rows) => {
    let row = rows.find((p) => p.id === id)
    if (!row) rows.push(row = blank(id))
    row.songs ??= []
    row.bills ??= []
    row.calls ??= []
    return change(row)
  })
}
const memosOf = async (id: string): Promise<StoredMemo[]> => sortMemos((await memos.list()).filter((m) => m.characterId === id))
const newest = <T extends { at: number }>(list: T[]): T[] => list.sort((a, b) => b.at - a.at)

const LOADERS: { [K in HisAppId]: (id: string) => Promise<HisAppData[K]> } = {
  memo: async (id) => ({ memos: await memosOf(id), ours: await ourNotes(id) }),
  album: async (id) => newest([...await yourPhotos(id), ...(await phone(id)).shots]),
  // 和你的那段放最前面，像置頂；你們的群聊和別人的照時間排。
  chats: async (id) => {
    const { chats, draft } = await phone(id)
    const [ours, groups, kept] = await Promise.all([ourChat(id, !!draft), ourGroups(id), ourKept(id)])
    return { logs: [...(ours ? [ours] : []), ...newest([...groups, ...chats])], ...(draft ? { draft } : {}), ...(kept.length ? { kept } : {}) }
  },
  browser: async (id) => newest((await phone(id)).visits),
  music: async (id) => newest((await phone(id)).songs),
  wallet: async (id) => {
    const ours = await ourMoney(id)
    return { ...ours, bills: newest([...ours.bills, ...(await phone(id)).bills]) }
  },
  calls: async (id) => newest([...await ourCalls(id), ...(await phone(id)).calls]),
  usage: async (id) => { const { usage } = await phone(id); return usage ? [usage] : [] },
}

const NOTICES = 3
/** 鎖屏上：你最近傳的那句、群裡的最後一句，和別人最後一句、他還沒回的。 */
async function noticesOf(id: string): Promise<Notice[]> {
  const [ours, { chats }] = await Promise.all([noticesFrom(id), phone(id)])
  const others = chats.filter((c) => c.lines.at(-1)?.from === 'them')
    .map((c): Notice => ({ id: c.id, app: 'chats', item: c.id, from: c.name, seed: c.seed, avatarId: c.avatarId, text: c.lines.at(-1)!.text, at: c.at }))
  return newest([...ours, ...others]).slice(0, NOTICES)
}

/** 把一批新內容放進去，有新東西的 App 亮起來。回傳這次多出來的開銷和收入。 */
function pour(row: PhoneRow, news: PhoneNews): number {
  const lit = (app: HisAppId, added: unknown[]): void => { if (added.length) markFresh(row, app) }
  lit('album', news.shots.filter((s) => putShot(row, s)))
  lit('browser', news.visits.filter((v) => putVisit(row, v)))
  lit('chats', news.chats.filter((c) => putChat(row, c)))
  lit('music', news.songs.filter((s) => putSong(row, s)))
  const bills = news.bills.filter((b) => putBill(row, b))
  lit('wallet', bills)
  lit('calls', news.calls.filter((c) => putCall(row, c)))
  if (news.draft && putDraft(row, news.draft)) markFresh(row, 'chats')
  if (news.usage) row.usage = news.usage
  if (news.lock) putLock(row, news.lock)
  if (news.look) putLook(row, news.look)
  return bills.reduce((n, b) => n + b.amount, 0)
}

const repo: HisPhoneRepo = {
  async lock(id) {
    const [{ lock }, notices] = await Promise.all([phone(id), noticesOf(id)])
    return { ...(lock ? { lock } : {}), notices }
  },
  async unlock(id, code) {
    const { lock } = await phone(id)
    return !lock || lock.code === code
  },
  setLock: (id, lock) => edit(id, (row) => putLock(row, lock)),
  setLook: (id, look) => edit(id, (row) => putLook(row, look)),
  app: (characterId, id) => LOADERS[id](characterId),
  contents: async (id) => ({ ...await phone(id), memos: await memosOf(id) }),
  since: sinceDay,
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
    const spent = await edit(id, (row) => {
      if (wrote) markFresh(row, 'memo')
      row.madeAt = now
      return pour(row, news)
    })
    await settle(id, news.balance, spent)
  },
  addLine: (id, chatId, text, you) => edit(id, (row) => {
    const chat = row.chats.find((c) => c.id === chatId)
    if (!chat) return
    chat.lines.push(you ? { from: 'him', text, you: true } : { from: 'them', text })
    chat.at = Date.now()
    newest(row.chats)
  }),
  setEvery: (id, hours) => edit(id, (row) => { row.every = hours }),
  setCatch: (id, chance) => edit(id, (row) => { row.catch = chance }),
  opened: (id) => edit(id, (row) => { row.peek = { at: Date.now(), apps: [] } }),
  looked: (id, app) => edit(id, (row) => {
    row.fresh = row.fresh?.filter((x) => x !== app)
    const peek = row.peek ?? { at: Date.now(), apps: [] }
    row.peek = { ...peek, apps: [...new Set([...peek.apps, app])] }
  }),
  found: (id, secret) => edit(id, (row) => {
    if (row.secrets?.includes(secret)) return false
    row.secrets = [...row.secrets ?? [], secret]
    return true
  }),
  caught: (id, saw) => edit(id, (row) => { if (row.peek) row.peek = { ...row.peek, found: saw, known: true } }),
  async clear(id) {
    await memos.update((rows) => { for (const m of rows.filter((x) => x.characterId === id)) rows.splice(rows.indexOf(m), 1) })
    await phones.update((rows) => {
      const old = rows.find((p) => p.id === id)
      const at = old ? rows.indexOf(old) : rows.length
      rows.splice(at, 1, { ...blank(id), ...(old?.every === undefined ? {} : { every: old.every }), ...(old?.catch ? { catch: old.catch } : {}) })
    })
  },
}

export default repo
