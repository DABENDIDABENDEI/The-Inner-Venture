// 給人看和給 AI 看的字：卡片、帳單、你們之間送過的東西。
import type { ShareCard } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { giftShop, giftSrc } from '@/core/gifts'
import type { Bill, Deal } from '../types'
import { ALL } from '../types'
import { hidden, luckiest, partsOf, yuan } from './deals'
import { usualOf } from './wraps'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`wallet.${key}`, args)
export const VIEW = 'wallet/deal'

/** 這是什麼：紅包、轉帳、禮物「圍巾」。 */
export const thing = (d: Pick<Deal, 'kind' | 'item'>): string => (d.item ? t('thing.gift', { name: d.item.name }) : t(`thing.${d.kind}${d.kind === 'gift' ? 'Plain' : ''}`))
/** 前面的圖示。 */
export const iconOf = (d: Pick<Deal, 'kind'>): string => ({ red: 'packet', transfer: 'swap', gift: 'gift' })[d.kind]
/** 包裝寫給 AI 看。以前沒有包裝的不寫。 */
const wrapText = (d: Deal): string => (d.wrap ? t('ai.wrap', { wrap: t(`wrap.${d.wrap}`) }) : '')
/** 他寫的標記，聊天記錄照這個給他看。平常用的那款包裝不寫，他才不會每次都照抄。 */
export const markOf = (d: Deal, wrap = d.wrap && d.wrap !== usualOf(d.from) ? t(`wrap.${d.wrap}`) : ''): string => (d.item ? `<gift>${[d.item.name, d.note, wrap].filter(Boolean).join('｜')}</gift>` : `<pay>${[t(`thing.${d.kind}`), yuan(d.cents), d.note, wrap].filter(Boolean).join('｜')}</pay>`)

/** 你發的寫成一句話給 AI 看。to：指定給群裡哪一位。 */
function told(d: Deal, user: string, to?: string): string {
  const args = { user, to, n: yuan(d.cents), text: d.note, name: d.item?.name, parts: partsOf(d) }
  const said = d.note ? t(d.item && !d.ask ? 'ai.card' : 'ai.note', args) : ''
  const kind = d.ask ? 'ask' : d.to === ALL ? 'group' : d.kind
  return `（${t(`ai.sent.${kind}`, args)}${to ? t('ai.only', args) : ''}${said}${d.ask ? '' : wrapText(d)}）`
}
/** 聊天裡的卡片。mine：你發的。他送的禮物不寫是什麼，拆了才知道。 */
export function cardFor(d: Deal, user: string, to?: string): ShareCard {
  const mine = d.from === 'me'
  return { title: d.item?.name && mine ? thing(d) : t(`thing.${d.kind}Plain`), ...(d.note && (mine || !d.item) ? { note: d.note } : {}), icon: iconOf(d), text: mine ? told(d, user, to) : markOf(d), view: { key: VIEW, ref: d.id }, ...(mine ? {} : { mark: markOf(d) }) }
}

/** 卡片和場景最上面那行：誰給誰的什麼。 */
export function titleOf(d: Deal, nameOf: (id: string) => string): string {
  const mine = d.from === 'me'
  if (d.ask) return t('open.ask', { name: nameOf(d.to) })
  if (d.to === ALL) return mine ? t('open.redAllMine') : t('open.redAll', { name: nameOf(d.from) })
  return t(`open.${d.kind}${mine ? 'Mine' : ''}`, { name: nameOf(mine ? d.to : d.from) })
}

/** 帳單上寫什麼。name：對方的名字。買禮物的寫店名。 */
export function billTitle(b: Bill, name: string): string {
  if (b.kind === 'gift') return i18n.global.t(`common.shops.${giftShop(b.art)}`)
  if (b.kind === 'back') return t('bill.back', { text: b.art ? b.text : t(`thing.${b.text}`) })
  const way = b.kind === 'red' || b.kind === 'transfer' ? (b.cents < 0 ? 'Out' : 'In') : ''
  return t(`bill.${b.kind}${way}`, { name, text: b.text ?? '' })
}

const when = (at: number): string => formatDateTime(new Date(at))
/** 你們之間的一筆，寫給角色看：「你」是角色。 */
export function dealLine(d: Deal, user: string): string {
  const his = d.from !== 'me'
  const args = { user, what: d.item ? d.item.name : t(`thing.${d.kind}`), n: yuan(d.cents) }
  const main = t(`ai.line.${d.ask ? 'ask' : `${his ? 'his' : 'mine'}${d.item ? 'Gift' : 'Money'}`}`, args)
  const note = d.note ? t(d.item ? 'ai.card' : 'ai.note', { text: d.note }) : ''
  const end = hidden(d) ? t('ai.state.way', { user, at: when(d.dueAt!) }) : t(`ai.state.${d.ask ? 'ask.' : his ? 'his.' : 'mine.'}${d.state ?? 'open'}`, { user })
  return `- ${when(d.at)} ${main}${note}${d.ask ? '' : wrapText(d)}${t('ai.stop')}${end}`
}
/** 群紅包誰拿到多少。 */
export function groupLine(d: Deal, nameOf: (id: string) => string): string {
  const best = luckiest(d, Infinity)
  const rows = d.takes.map((x) => `${nameOf(x.who)} ${yuan(x.cents)}${x.who === best ? t('ai.best') : ''}`)
  return `- ${t('ai.group', { name: nameOf(d.from), n: yuan(d.cents), parts: partsOf(d) })}${rows.join('、')}`
}

/** 把收到的禮物給別人看。 */
export const giftCard = (d: Deal, user: string, who: string): ShareCard => ({
  title: d.item!.name, note: t('home.from', { name: who }), src: giftSrc(d.item!.art), icon: 'gift',
  text: `（${t('links.shareText', { user, name: d.item!.name, who })}${d.note ? t('ai.card', { text: d.note }) : ''}）`, link: { feature: 'wallet', screen: 'home', query: { deal: d.id } },
})
