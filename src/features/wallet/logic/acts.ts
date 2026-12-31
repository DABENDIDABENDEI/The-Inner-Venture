// 角色在聊天裡能做的：發紅包或轉帳、送禮物、決定收不收你給的。和他知道的：你們之間送過什麼。
import { loadRepo, type ChatAction, type ChatLinkContext } from '@/core/feature'
import { formatDateTime } from '@/core/i18n'
import { giftArtOf, giftPrice } from '@/core/gifts'
import { listCharacters } from '@/core/identity'
import { readWhen } from '@/core/talk'
import { wording } from '@/core/wording'
import { ALL, type Deal, type Wrap } from '../types'
import { DAY, hidden, isOpen, readCents, waitingFor, yuan } from './deals'
import { decide, hisSend, walletRepo } from './flow'
import { cardFor, dealLine, groupLine, thing } from './words'
import { readWrap } from './wraps'

const RECENT = 8
/** 一樣的東西這麼久以內不重複送。 */
const AGAIN = 3 * DAY
/** 剛被換掉的卡片（重新生成）。刪除要一點時間，先記著，才不會被當成還沒收。 */
export const dropped = new Set<string>()
const live = async (): Promise<Deal[]> => (await (await walletRepo()).deals()).filter((d) => !d.sample && !(dropped.has(d.id) && isOpen(d)))
const pieces = (text: string): string[] => text.split(/[｜|\n]/).map((x) => x.trim()).filter(Boolean)
/** 把「星空款」那一段拿出來，剩下的照原本的順序。 */
function unwrap(text: string): { rest: string[]; wrap?: Wrap } {
  const all = pieces(text)
  const at = all.findIndex((x, i) => i > 0 && readWrap(x))
  return at < 0 ? { rest: all } : { rest: all.filter((_, i) => i !== at), wrap: readWrap(all[at]) }
}
const bare = (s: string): string => s.replace(/^[《「『“"]+|[》」』”"]+$/g, '').trim()

export interface PaySaid { kind: 'red' | 'transfer'; cents: number; note: string; wrap?: Wrap }
/** 「红包｜5.20｜祝福语｜星空款」。順序寫錯、少寫種類也看得懂；沒有金額就不算。 */
export function readPay(text: string): PaySaid | undefined {
  const { rest: all, wrap } = unwrap(text)
  const at = all.findIndex((x) => /^[^\d]{0,6}\d[\d,.，]*\s*(元|块|塊|RMB|CNY)?\s*$/i.test(x))
  const money = all[at] ?? all.find((x) => /\d/.test(x))
  const cents = money && readCents(money)
  if (!cents) return
  const note = all.filter((x) => x !== money && !/^(发|發)?(红包|紅包|转账|转帐|轉帳|轉賬)$/.test(x)).map(bare).join(' ').slice(0, 60)
  return { kind: /转账|转帐|轉帳|轉賬/.test(all[0]) ? 'transfer' : 'red', cents, note, ...(wrap ? { wrap } : {}) }
}
/** 「名称｜小卡上的话｜送达时间｜星空款」。後面兩樣可以不寫。 */
export function readGift(text: string, now = Date.now()): { name: string; note: string; dueAt?: number; wrap?: Wrap } | undefined {
  const { rest: [first, ...rest], wrap } = unwrap(text)
  const name = bare(first ?? '').slice(0, 20)
  if (!name) return
  const last = rest.at(-1)
  const dueAt = rest.length > 1 || (last && last.length < 18) ? readWhen(last ?? '', now) : undefined
  return { name, note: (dueAt ? rest.slice(0, -1) : rest).map(bare).join('\n').slice(0, 160), ...(dueAt ? { dueAt } : {}), ...(wrap ? { wrap } : {}) }
}

async function membersOf({ chatId }: ChatLinkContext): Promise<{ id: string; name: string; nick?: string }[] | undefined> {
  return (await (await loadRepo<{ getContact(id: string): Promise<{ members?: { id: string; name: string; nick?: string }[] } | undefined> }>('chat')).getContact(chatId))?.members
}
const between = (deals: Deal[], { characterId, chatId }: ChatLinkContext, group: boolean): Deal[] => deals.filter((d) => (group ? d.chatId === chatId : d.from === characterId || d.to === characterId))

/** 最近送過、發過的，舊的在前。只有你們兩個之間的。 */
export async function gaveText(ctx: ChatLinkContext): Promise<string> {
  const rows = (await live()).filter((d) => d.to !== ALL && (d.from === ctx.characterId || d.to === ctx.characterId)).slice(0, RECENT).reverse()
  return rows.length ? `${wording('wallet.links.knowText', { user: ctx.userName })}\n${rows.map((d) => dealLine(d, ctx.userName)).join('\n')}` : ''
}
/** 他現在有多少錢、發出去還沒人收的、已經訂好在路上的。 */
async function payState(ctx: ChatLinkContext, kind: 'money' | 'gift'): Promise<string> {
  const members = await membersOf(ctx)
  const mine = between(await live(), ctx, !!members).filter((d) => d.from !== 'me' && isOpen(d) && (d.kind === 'gift') === (kind === 'gift') && d.to !== ALL)
  const cents = members || !ctx.characterId ? undefined : await (await walletRepo()).balance(ctx.characterId)
  return [
    ...(cents === undefined ? [] : [wording('wallet.links.balance', { n: yuan(cents) })]),
    ...(mine.length ? [wording('wallet.links.open', { user: ctx.userName, list: mine.map((d) => `${thing(d)}${hidden(d) ? `（${formatDateTime(new Date(d.dueAt!))}）` : ''}`).join('、') })] : []),
  ].join('\n')
}

async function pay(text: string, ctx: ChatLinkContext): Promise<false> {
  const said = readPay(text)
  if (!said || !ctx.characterId) return false
  const members = await membersOf(ctx)
  const waiting = between(await live(), ctx, !!members).some((d) => d.from === ctx.characterId && isOpen(d) && d.kind === said.kind && d.cents === said.cents)
  if (!waiting) ctx.post?.({ share: cardFor(await hisSend(ctx, said, members?.map((m) => m.id)), ctx.userName) })
  return false
}
async function gift(text: string, ctx: ChatLinkContext): Promise<false> {
  const said = readGift(text)
  if (!said || !ctx.characterId) return false
  const now = Date.now()
  if ((await live()).some((d) => d.from === ctx.characterId && d.item?.name === said.name && now - d.at < AGAIN)) return false
  const art = giftArtOf(said.name)
  const { name, note, dueAt, wrap } = said
  const made = await hisSend(ctx, { kind: 'gift', cents: Math.round(giftPrice(art) * 100), note, item: { name, art }, wrap, ...(dueAt ? { dueAt } : {}) })
  // 訂好以後才送到的不顯示，到的時候才知道。
  if (!dueAt) ctx.post?.({ share: cardFor(made, ctx.userName) })
  return false
}

const YES = /^\s*(收下|领|領|买|買|付)/
const NO = /退|不收|不要|不付|拒|还给|還給|^no\b/i
/** 他寫的是收下還是退回。開頭寫了收下就算，後面說「不要再发了」不是退回。 */
export const saysYes = (text: string): boolean => YES.test(text) || !NO.test(text)
/** 等著群裡的某位、或這位角色收的。 */
const pending = async (ctx: ChatLinkContext, who?: string): Promise<Deal[]> => {
  const all = await live()
  const ids = who ? [who] : (await membersOf(ctx))?.map((m) => m.id) ?? [ctx.characterId ?? '']
  return ids.flatMap((id) => waitingFor(all, id, ctx.chatId))
}
async function takeIt(text: string, ctx: ChatLinkContext): Promise<false> {
  for (const d of ctx.characterId ? await pending(ctx, ctx.characterId) : []) {
    const event = await decide(d, ctx.characterId!, saysYes(text))
    if (event) ctx.post?.({ event, first: true })
  }
  return false
}
/** 群裡最近的紅包，誰搶到多少。 */
const groupReds = async (ctx: ChatLinkContext, now = Date.now()): Promise<Deal[]> => (await live()).filter((d) => d.chatId === ctx.chatId && d.to === ALL && now - d.at < DAY / 24).slice(0, 2).reverse()
async function takeState(ctx: ChatLinkContext): Promise<string> {
  const [rows, reds, cards] = await Promise.all([pending(ctx), groupReds(ctx), listCharacters()])
  const nameOf = (id: string): string => (id === 'me' ? ctx.userName : cards.find((c) => c.id === id)?.name ?? '')
  return [
    ...rows.map((d) => wording(d.ask ? 'wallet.links.waitAsk' : 'wallet.links.wait', { user: ctx.userName, name: nameOf(d.to), text: thing(d), n: yuan(d.cents) })),
    ...(reds.length ? [wording('wallet.links.grabbed', { list: reds.map((d) => groupLine(d, nameOf)).join('\n') })] : []),
  ].join('\n')
}

export const acts: ChatAction[] = [
  { tag: 'pay', label: 'wallet.links.pay', short: 'wallet.links.payShort', icon: 'wallet', guide: 'wallet.links.payGuide', groupGuide: 'wallet.links.payGroup', defaultOn: true, group: 'also', about: 'gifts', state: (ctx) => payState(ctx, 'money'), run: pay },
  { tag: 'gift', label: 'wallet.links.gift', short: 'wallet.links.giftShort', icon: 'gift', guide: 'wallet.links.giftGuide', defaultOn: true, group: 'also', about: 'gifts', state: (ctx) => payState(ctx, 'gift'), run: gift },
  {
    tag: 'take', label: 'wallet.links.take', short: 'wallet.links.takeShort', icon: 'check', guide: 'wallet.links.takeGuide', defaultOn: true, group: 'also',
    ready: async (ctx) => !!(await pending(ctx)).length || !!(await groupReds(ctx)).length, state: takeState, run: takeIt,
  },
]
