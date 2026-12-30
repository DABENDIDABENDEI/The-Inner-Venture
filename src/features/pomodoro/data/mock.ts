import { companionFor, meFor, SAMPLE_CHARACTER } from '@/core/identity'
import { collection, newId } from '@/core/storage'
import { mmss } from '../logic/clock'
import { options } from '../logic/options'
import { dayOf, togetherWith, totalOf } from '../logic/records'
import type { PomoChatLine, PomoRecord } from '../types'
import type { PomodoroRepo } from './repo'

type Line = PomoChatLine & { characterId: string }
const line = (id: string, from: Line['from'], text: string, time: string): Line => ({ id, from, text, time, characterId: SAMPLE_CHARACTER })
/** 每位角色各聊各的，範例只屬於範例裡的他。 */
const SAMPLE: Line[] = [
  line('c1', 'them', '休息一会儿吧，我们一起', '8:30'), line('c2', 'me', '不，我要专心', '8:58'),
  line('c3', 'them', '好吧，加油特种兵', '9:00'), line('c4', 'them', '那我自己玩', '9:01'), line('c5', 'them', '真是「好学生」', '9:01'),
]
const lines = collection<Line>('pomodoro_talk', SAMPLE, () => undefined)
const records = collection<PomoRecord>('pomodoro_sessions', [], () => undefined)
/** 每位角色留最近幾句。 */
const KEEP = 60

const repo: PomodoroRepo = {
  async getSession() {
    const him = await companionFor('pomodoro')
    const me = await meFor({ characterId: him?.id })
    const all = await records.list()
    return {
      companion: { id: him?.id ?? '', name: him?.name ?? '', avatarSeed: him?.seed ?? 0, avatarId: him?.avatarId },
      self: { avatarSeed: me?.seed ?? 4, avatarId: me?.avatarId },
      togetherMinutes: togetherWith(all, him?.id),
      round: totalOf(all, dayOf(Date.now())).done + 1,
    }
  },
  async getToday() { return totalOf(await records.list(), dayOf(Date.now())) },
  async record(minutes, full, at) {
    const him = await companionFor('pomodoro').catch(() => undefined)
    const row: PomoRecord = { id: newId(), at, minutes, full, task: options.value.task, characterId: him?.id, name: him?.name }
    await records.update((rows) => { rows.push(row) })
    return row
  },
  async listRecords() { return (await records.list()).sort((a, b) => b.at - a.at) },
  removeRecord: (id) => records.update((rows) => { rows.splice(0, rows.length, ...rows.filter((r) => r.id !== id)) }),
  async listChat(id) { return (await lines.list()).filter((l) => l.characterId === id) },
  async sendChat(id, text, from = 'me') {
    const now = new Date()
    const row: Line = { id: newId(), characterId: id, from, text, time: mmss(now.getHours() * 60 + now.getMinutes()).replace(/^0/, '') }
    await lines.update((rows) => {
      rows.push(row)
      const mine = rows.filter((l) => l.characterId === id)
      const old = new Set(mine.slice(0, Math.max(0, mine.length - KEEP)))
      if (old.size) rows.splice(0, rows.length, ...rows.filter((l) => !old.has(l)))
    })
    return row
  },
}

export default repo
