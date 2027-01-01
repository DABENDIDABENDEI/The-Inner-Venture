import { matches, rows as matchRows } from './matches'
import type { GamesRepo } from './repo'
import { rounds, rows as roundRows } from './rounds'

/** 兩張表都找，id 不會重複。 */
async function inBoth(change: (rows: { id: string; at: number }[]) => void): Promise<void> {
  await matchRows.update(change)
  await roundRows.update(change)
}
const repo: GamesRepo = {
  ...matches, ...rounds,
  pick: (id) => inBoth((rows) => { for (const row of rows) if (row.id === id) row.at = Date.now() }),
  drop: (id) => inBoth((rows) => { rows.splice(0, rows.length, ...rows.filter((row) => row.id !== id)) }),
}

export default repo
