// 猜詞、你畫我猜、二十問、真心話。沒玩完的整局留著當存檔；結束的只有最近一局留著對話和圖。
import { collection, newId } from '@/core/storage'
import { needsWord, nextWord } from '../logic/round'
import type { Round } from '../types'
import { SAVES, type GamesRepo } from './repo'

const MAX = 200
export const rows = collection<Round>('games_rounds', [], () => undefined)
const byTime = (a: Round, b: Round): number => b.at - a.at

export const rounds: Pick<GamesRepo, 'rounds' | 'roundOf' | 'open' | 'keep'> = {
  async rounds() { return (await rows.list()).sort(byTime) },
  async roundOf(game) { return (await rows.list()).filter((r) => r.game === game).sort(byTime)[0] },
  open: (setup) => rows.update((all) => {
    all.sort(byTime)
    const round: Round = { ...setup, id: newId(), talk: [], used: 0, shown: 0, strokes: [], redraws: 0, at: Date.now(), ...(needsWord(setup) ? { word: nextWord(all) } : {}) }
    const saves = all.filter((r) => r.game === setup.game && !r.end && (r.used || r.strokes.length)).slice(0, SAVES - 1)
    const kept = all.filter((r) => r.game !== setup.game || r.end || saves.includes(r))
      .map((r) => (r.game === setup.game && r.end ? { ...r, strokes: [], talk: r.game === 'truth' ? r.talk.slice(-8) : [] } : r))
    const full = kept.filter((r) => r.end).slice(MAX)
    all.splice(0, all.length, round, ...kept.filter((r) => !full.includes(r)))
    return round
  }),
  keep: (id, change) => rows.update((all) => {
    const found = all.find((r) => r.id === id)
    if (found) change(found)
  }),
}
