// 打開 App 後在背後跑的：禮物到時間就送到、放太久的退回、他沒說要不要收的幫他收下、做完事情記零錢。
import { aiReady } from '@/core/ai'
import { emit, on } from '@/core/events'
import { isUsable, type CardRef } from '@/core/feature'
import { dropped } from './acts'
import { isOpen } from './deals'
import { earn, RATE } from './earn'
import { check, decide, walletRepo } from './flow'
import { VIEW } from './words'

const EVERY = 30_000
const FIRST = 6000
/** 他回了這麼多次話都沒提，就當作收下了。沒有設 API 時馬上收。 */
const PATIENCE = 3

/** 他回完話了，還有沒決定的就等下一次。請他買東西的不能替他答應。 */
export async function nudge(chatId: string): Promise<void> {
  const repo = await walletRepo()
  for (const d of (await repo.deals()).filter((x) => x.chatId === chatId && x.from === 'me' && isOpen(x))) {
    const missed = (d.missed ?? 0) + 1
    if (d.ask || (aiReady.value && missed < PATIENCE)) { await repo.change(d.id, (x) => { x.missed = missed; return [] }); continue }
    const event = await decide(d, d.to, true)
    if (event) emit('chat:event', { chatId, event })
  }
}
/** 訊息刪掉或重新生成了：還沒收的當作沒發生過，收了的留著。 */
export async function onDropped(refs: CardRef[]): Promise<void> {
  const ids = refs.filter((r) => r.key === VIEW).map((r) => r.ref)
  if (!ids.length) return
  for (const id of ids) dropped.add(id)
  const repo = await walletRepo()
  for (const id of ids) {
    const d = await repo.deal(id)
    if (d && isOpen(d)) await repo.drop(id)
  }
}

export default function start(): void {
  const run = (what: () => Promise<unknown>): void => { if (isUsable('wallet')) what().catch((err) => { console.warn('[wallet] background failed', err) }) }
  const look = (): void => run(() => check())
  on('chat:reply-finished', ({ chatId }) => run(() => nudge(chatId)))
  on('chat:dropped', ({ refs }) => run(() => onDropped(refs)))
  on('pomodoro:finished', ({ minutes, at }) => run(() => earn('focus', String(at), minutes * RATE.focus)))
  on('games:finished', ({ id, game, won }) => run(() => earn('game', id, won ? RATE.win : RATE.played, game)))
  on('calendar:task-done', ({ id, date, name }) => run(() => earn('plan', `${id}-${date}`, RATE.plan, name)))
  on('diary:written', ({ id }) => run(() => earn('diary', id, RATE.diary)))
  setTimeout(look, FIRST)
  setInterval(look, EVERY)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look() })
}
