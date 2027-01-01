// 棋局。沒下完的整局留著當存檔；下完的留著算戰績，同一種棋只有最近一局留著棋步和對話。
import { collection, newId } from '@/core/storage'
import type { Match } from '../types'
import { SAVES, type GamesRepo } from './repo'

const MAX = 300
export const rows = collection<Match>('games_matches', [], () => undefined)
const byTime = (a: Match, b: Match): number => b.at - a.at

export const matches: Pick<GamesRepo, 'matches' | 'matchOf' | 'begin' | 'save'> = {
  async matches() { return (await rows.list()).sort(byTime) },
  async matchOf(game) { return (await rows.list()).filter((m) => m.game === game).sort(byTime)[0] },
  begin: (setup) => rows.update((all) => {
    const match: Match = { ...setup, id: newId(), moves: [], talk: [], spoke: 0, spokeAt: 0, at: Date.now() }
    all.sort(byTime)
    const saves = all.filter((m) => m.game === setup.game && !m.end && m.moves.length).slice(0, SAVES - 1)
    const kept = all.filter((m) => m.game !== setup.game || m.end || saves.includes(m)).map((m) => (m.game === setup.game && m.end ? { ...m, moves: [], talk: [] } : m))
    // 戰績太多時先拿掉舊的戰績，存檔留著。
    const full = kept.filter((m) => m.end).slice(MAX)
    all.splice(0, all.length, match, ...kept.filter((m) => !full.includes(m)))
    return match
  }),
  save: (id, change) => rows.update((all) => {
    const found = all.find((m) => m.id === id)
    if (found) change(found)
  }),
}
