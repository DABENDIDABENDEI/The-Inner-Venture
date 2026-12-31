// 發出去、收下、退回、過期、送到。每一步都同時記兩邊的帳，並在對話裡寫一行，角色才知道。
import { emit } from '@/core/events'
import { isUsable, loadRepo, type ChatLinkContext, type ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { callMe, listCharacters, meFor } from '@/core/identity'
import type { WalletRepo } from '../data/repo'
import { ALL, type Deal, type Item, type NewBill, type NewDeal, type Take, type Wrap } from '../types'
import { canTake, hidden, isOpen, LATE, leftIn, ownerOf, partsOf, payerOf, shuffle, split } from './deals'
import { cardFor, thing } from './words'
import { usualOf } from './wraps'

export const walletRepo = (): Promise<WalletRepo> => loadRepo<WalletRepo>('wallet')
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`wallet.${key}`, args)
const other = (d: Pick<Deal, 'from' | 'to'>, who: string): string => (d.from === who ? d.to : d.from)
/** 這一筆記在誰的帳上。 */
const bill = (d: NewDeal, who: string, cents: number, kind: NewBill['kind'] = d.kind): NewBill =>
  ({ who, kind, cents, other: other(d, who), ...(d.item ? { text: d.item.name, art: d.item.art } : kind === 'back' ? { text: d.kind } : {}) })

/** 角色錢不夠時，先從銀行卡轉一筆進來，餘額才不會變成負的。 */
async function topUp(who: string, cents: number): Promise<void> {
  const repo = await walletRepo()
  const now = await repo.balance(who)
  if (who === 'me' || now === undefined || now >= cents) return
  await repo.log({ who, kind: 'bank', cents: Math.ceil((cents - now) / 50_000) * 50_000 })
}

export interface Out { kind: Deal['kind']; to: string; cents: number; note: string; item?: Item; wrap?: Wrap; ask?: boolean; parts?: number; even?: boolean }
const PACE = 600
/** 群裡搶紅包：一位接一位，隔不到一秒。 */
const grab = (who: string[], cuts: number[], now: number): Take[] => who.slice(0, cuts.length).map((id, i) => ({ who: id, cents: cuts[i], at: now + PACE * (i + 1) + Math.round(Math.random() * 500) }))
function tellGrabs(d: Deal): void {
  for (const x of d.takes) setTimeout(() => emit('chat:event', { chatId: d.chatId, event: { kind: 'take', by: x.who, to: d.from, text: t('thing.red') } }), Math.max(0, x.at - Date.now()))
}
/** 發給整個群的紅包。from 以外的成員馬上來搶；角色發的會留一份給你。 */
async function toGroup(chatId: string, from: string, out: Out, members: string[]): Promise<Deal> {
  const others = shuffle(members.filter((id) => id !== from))
  const parts = Math.min(from === 'me' ? Math.min(out.parts ?? others.length, others.length) : others.length + 1, out.cents)
  const takes = grab(others, split(out.cents, parts, out.even).slice(0, from === 'me' ? parts : others.length), Date.now())
  const deal: NewDeal = { kind: 'red', from, to: ALL, chatId, cents: out.cents, note: out.note, wrap: out.wrap, parts, takes, ...(from === 'me' ? { state: 'done' as const, endAt: takes.at(-1)?.at } : {}) }
  await topUp(from, out.cents)
  const made = await (await walletRepo()).open(deal, [bill(deal, from, -out.cents), ...takes.map((x) => ({ ...bill(deal, x.who, x.cents), other: from, at: x.at }))])
  tellGrabs(made)
  return made
}

/** 你發出去，回傳要放進對話的卡片。members：群聊的成員。 */
export async function send(ctx: ChatLinkContext, out: Out, members: string[] = [], toName?: string): Promise<ShareCard> {
  const { parts: _, even: __, ...rest } = out
  const deal: NewDeal = { ...rest, from: 'me', chatId: ctx.chatId }
  const made = out.to === ALL ? await toGroup(ctx.chatId, 'me', out, members) : await (await walletRepo()).open(deal, out.ask ? [] : [bill(deal, 'me', -out.cents)])
  return cardFor(made, ctx.userName, toName)
}
/** 角色發出來。沒挑包裝就用他平常的那款。dueAt：禮物晚一點才送到，先不放卡片。 */
export async function hisSend(ctx: ChatLinkContext, said: Omit<Out, 'to'> & { dueAt?: number }, members?: string[]): Promise<Deal> {
  const from = ctx.characterId!
  const out = { ...said, wrap: said.wrap ?? usualOf(from) }
  if (members && out.kind === 'red') return toGroup(ctx.chatId, from, { ...out, to: ALL }, members)
  const deal: NewDeal = { ...out, from, to: 'me', chatId: ctx.chatId }
  await topUp(from, out.cents)
  return (await walletRepo()).open(deal, [bill(deal, from, -out.cents)])
}

/** 收下（請人付錢的那種是付錢）。by 是 me 或角色 id；已經收過、過期的什麼都不做。 */
export async function take(id: string, by: string): Promise<Deal | undefined> {
  const now = Date.now()
  const repo = await walletRepo()
  const before = await repo.deal(id)
  if (!before || !canTake(before, by)) return
  if (before.ask) await topUp(by, before.cents)
  return repo.change(id, (d) => {
    if (!canTake(d, by)) return
    const cents = d.to === ALL && partsOf(d) - d.takes.length > 1 ? split(leftIn(d), partsOf(d) - d.takes.length)[0] : leftIn(d)
    delete d.sample
    d.takes = [...d.takes, { who: ownerOf(d) === ALL ? by : ownerOf(d), cents, at: now }]
    if (d.takes.length >= partsOf(d)) Object.assign(d, { state: 'done', endAt: now })
    if (d.ask) return [bill(d, by, -d.cents)]
    return d.item ? [] : [{ ...bill(d, by, cents), other: d.from }]
  })
}
/** 退回，錢回到付的人那裡。late：過期。 */
export async function giveBack(id: string, late = false): Promise<Deal | undefined> {
  return (await walletRepo()).change(id, (d) => {
    if (!isOpen(d)) return
    const left = leftIn(d)
    Object.assign(d, { state: late ? 'late' : 'back', endAt: Date.now() })
    return d.ask || !left ? [] : [bill(d, payerOf(d), left, 'back')]
  })
}

/** 你收下或退回他給的，他會知道並回你。 */
export async function answer(id: string, yes: boolean): Promise<Deal | undefined> {
  const done = yes ? await take(id, 'me') : await giveBack(id)
  if (done) emit('chat:event', { chatId: done.chatId, event: { kind: yes ? 'take' : 'back', by: 'me', to: done.from, text: thing(done) }, ask: true })
  return done
}
/** 他決定了你給他的（或請他付的）。回傳要寫在對話裡的那一行。 */
export async function decide(d: Deal, by: string, yes: boolean) {
  const done = yes ? await take(d.id, by) : await giveBack(d.id)
  const kind = d.ask ? (yes ? 'paid' as const : 'unpaid' as const) : yes ? 'take' as const : 'back' as const
  return done && { kind, by, to: 'me', text: d.ask ? d.item!.name : thing(d) }
}

async function arrive(d: Deal): Promise<void> {
  const done = await (await walletRepo()).change(d.id, (x) => { if (!hidden(x)) return; x.arrived = true; return [] })
  const him = done && (await listCharacters()).find((c) => c.id === d.from)
  if (!done || !him) return
  const user = callMe(await meFor({ characterId: d.from }))
  emit('companion:tell', { characterId: d.from, text: '', share: cardFor(done, user), notice: { from: 'wallet', text: t('notice.gift', { name: him.name }) } })
}
/** 到時間的禮物送到；放太久沒收的紅包和轉帳退回。 */
export async function check(now = Date.now()): Promise<void> {
  if (!isUsable('wallet')) return
  for (const d of await (await walletRepo()).deals()) {
    if (hidden(d) && d.dueAt! <= now) await arrive(d)
    else if (isOpen(d) && now - d.at > LATE && (d.kind !== 'gift' || d.ask)) await giveBack(d.id, true)
  }
}
