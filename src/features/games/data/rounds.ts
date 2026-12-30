// 猜詞、你畫我猜、二十問、真心話。同一種遊戲最多一局還沒結束；只有最近一局留著對話和圖。
import { collection, newId } from '@/core/storage'
import { needsWord, nextWord } from '../logic/round'
import type { Round } from '../types'
import type { GamesRepo } from './repo'

const MAX = 200
const rows = collection<Round>('games_rounds', [], () => undefined)
const byTime = (a: Round, b: Round): number => b.at - a.at

export const rounds: Pick<GamesRepo, 'rounds' | 'roundOf' | 'open' | 'keep'> = {
  async rounds() { return (await rows.list()).sort(byTime) },
  async roundOf(game) { return (await rows.list()).filter((r) => r.game === game).sort(byTime)[0] },
  open: (setup) => rows.update((all) => {
    all.sort(byTime)
    const round: Round = { ...setup, id: newId(), talk: [], used: 0, shown: 0, strokes: [], redraws: 0, at: Date.now(), ...(needsWord(setup) ? { word: nextWord(all) } : {}) }
    // 真心話回答過就算玩過，開新的一局時收進記錄。
    const kept = all.filter((r) => r.end || r.game !== setup.game || (r.game === 'truth' && r.used))
      .map((r) => (r.game !== setup.game ? r : { ...r, end: r.end ?? 'done' as const, strokes: [], talk: r.game === 'truth' ? r.talk.slice(-8) : [] }))
    all.splice(0, all.length, round, ...kept.slice(0, MAX))
    return round
  }),
  keep: (id, change) => rows.update((all) => {
    const found = all.find((r) => r.id === id)
    if (found) change(found)
  }),
}
