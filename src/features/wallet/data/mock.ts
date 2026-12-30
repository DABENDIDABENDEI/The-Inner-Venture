// 三張表：往來（deals）、帳單（bills）、角色有多少錢（purses）。你和角色記在同一本帳裡，角色手機的錢包讀的也是這份。
import { emit } from '@/core/events'
import { i18n } from '@/core/i18n'
import { callMe, listCharacters, meFor, SAMPLE_CHARACTER } from '@/core/identity'
import { collection, newId } from '@/core/storage'
import { isGiftOf } from '../logic/deals'
import { billTitle } from '../logic/words'
import type { Bill, Deal, NewBill, Purse } from '../types'
import type { WalletRepo } from './repo'

const HOUR = 3_600_000
const START = 100_000
/** 範例：示例角色送的一份，還沒拆。 */
const samples = (): Deal[] => [{ id: 'g1', kind: 'gift', from: SAMPLE_CHARACTER, to: 'me', chatId: 'him', cents: 7900, item: { name: '星星灯', art: 'lamp' }, note: '晚上怕黑的话就开着它。\n我不在的时候，让它陪你。', takes: [], at: Date.now() - 20 * HOUR, sample: true }]

const deals = collection<Deal>('wallet_deals', samples(), () => undefined)
const bills = collection<Bill>('wallet_bills', [{ id: 'start', who: 'me', kind: 'start', cents: START, at: Date.now() }], () => undefined)
const purses = collection<Purse>('wallet_purses', [], () => undefined)
const changed = (): void => emit('wallet:changed', undefined)
const newest = <T extends { at: number }>(rows: T[]): T[] => rows.slice().sort((a, b) => b.at - a.at)
const rowOf = (b: NewBill): Bill => ({ ...b, id: b.id ?? newId(), at: b.at ?? Date.now() })
async function write(rows: NewBill[]): Promise<void> {
  if (rows.length) await bills.update((all) => { all.push(...rows.map(rowOf)) })
}
const sum = (rows: Bill[]): number => rows.reduce((n, b) => n + b.cents, 0)

const repo: WalletRepo = {
  /** 示例角色刪掉了，範例的禮物也跟著不見。 */
  deals: async () => {
    const [rows, cards] = await Promise.all([deals.list(), listCharacters()])
    return newest(rows.filter((d) => !d.sample || cards.some((c) => c.id === d.from)))
  },
  deal: async (id) => (await deals.list()).find((d) => d.id === id),
  async open(deal, rows) {
    const made: Deal = { takes: [], ...deal, id: newId(), at: Date.now() }
    await deals.update((all) => { all.push(made) })
    await write(rows.map((b) => ({ ...b, deal: made.id })))
    changed()
    return made
  },
  async change(id, change) {
    const done = await deals.update((all) => {
      const deal = all.find((d) => d.id === id)
      const rows = deal && change(deal)
      return rows && { deal: { ...deal }, rows }
    })
    if (!done) return
    await write(done.rows.map((b) => ({ ...b, deal: id })))
    changed()
    return done.deal
  },
  async drop(id) {
    await deals.update((all) => { const i = all.findIndex((d) => d.id === id); if (i >= 0) all.splice(i, 1) })
    await bills.update((all) => { all.splice(0, all.length, ...all.filter((b) => b.deal !== id)) })
    changed()
  },
  bills: async (who) => newest((await bills.list()).filter((b) => b.who === who)),
  async log(bill) {
    const added = await bills.update((all) => {
      if (bill.id && all.some((b) => b.id === bill.id)) return false
      all.push(rowOf(bill))
      return true
    })
    if (added) changed()
    return added
  },
  async balance(who) {
    const rows = (await bills.list()).filter((b) => b.who === who)
    if (who === 'me') return sum(rows)
    const purse = (await purses.list()).find((p) => p.id === who)
    return purse && Math.max(0, purse.cents + sum(rows.filter((b) => b.at > purse.at)))
  },
  async tally(id, cents, spent) {
    const now = await repo.balance(id)
    const next = now === undefined ? cents : Math.max(0, now + spent)
    if (next === undefined) return
    await purses.update((all) => { all.splice(0, all.length, ...all.filter((p) => p.id !== id), { id, cents: next, at: Date.now() }) })
    changed()
  },
  async hisSide(id) {
    const [rows, all, cents, me] = await Promise.all([repo.bills(id), repo.deals(), repo.balance(id), meFor({ characterId: id })])
    const cards = await listCharacters()
    const nameOf = (other?: string): string => (other === 'me' ? callMe(me) : cards.find((c) => c.id === other)?.name ?? i18n.global.t('wallet.everyone'))
    return {
      ...(cents === undefined ? {} : { cents }),
      bills: rows.map((b) => ({ id: `us-${b.id}`, what: billTitle(b, nameOf(b.other)), amount: b.cents / 100, at: b.at })),
      gifts: all.filter((d) => isGiftOf(d, id)).map((d) => ({ id: d.id, name: d.item!.name, art: d.item!.art, note: d.note, at: d.endAt ?? d.at })),
    }
  },
}
export default repo
