// 打開 App 後看有沒有放了一天還沒下完的棋，用短信提醒一次。每種棋只看最近那個存檔。
import { emit } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { GamesRepo } from '../data/repo'
import type { Match } from '../types'
import { isMyTurn } from './match'

const DAY = 86_400_000
const WAIT = 4000

export const forgotten = (m: Match, now: number): boolean => isMyTurn(m) && !m.reminded && m.moves.length > 0 && now - m.at > DAY

export async function remind(now = Date.now()): Promise<void> {
  if (!isUsable('games') || !isUsable('sms')) return
  const repo = await loadRepo<GamesRepo>('games')
  const newest = (await repo.matches()).filter((m) => !m.end).filter((m, i, all) => all.findIndex((x) => x.game === m.game) === i)
  for (const m of newest.filter((x) => forgotten(x, now))) {
    await repo.save(m.id, (row) => { row.reminded = true })
    emit('notice:new', { from: 'games', text: i18n.global.t('games.notice.turn', { name: m.name, game: i18n.global.t(`games.list.${m.game}.name`) }) })
  }
}
export default function start(): void {
  setTimeout(() => { remind().catch((err) => console.warn('[games] remind failed', err)) }, WAIT)
}
