// 棋局。下完的留著算戰績；同一種棋只有最近一局留著棋步和對話。
import { collection, newId } from '@/core/storage'
import type { Match } from '../types'
import type { GamesRepo } from './repo'

const MAX = 300
const rows = collection<Match>('games_matches', [], () => undefined)
const byTime = (a: Match, b: Match): number => b.at - a.at

export const matches: Pick<GamesRepo, 'matches' | 'matchOf' | 'begin' | 'save'> = {
  async matches() { return (await rows.list()).sort(byTime) },
  async matchOf(game) { return (await rows.list()).filter((m) => m.game === game).sort(byTime)[0] },
  begin: (setup) => rows.update((all) => {
    const match: Match = { ...setup, id: newId(), moves: [], talk: [], spoke: 0, spokeAt: 0, at: Date.now() }
    const kept = all.filter((m) => m.end || m.game !== setup.game).map((m) => (m.game === setup.game ? { ...m, moves: [], talk: [] } : m))
    all.splice(0, all.length, match, ...kept.sort(byTime).slice(0, MAX))
    return match
  }),
  save: (id, change) => rows.update((all) => {
    const found = all.find((m) => m.id === id)
    if (found) change(found)
  }),
}
