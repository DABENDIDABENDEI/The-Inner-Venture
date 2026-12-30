import { emit } from '@/core/events'
import { SAMPLE_CHARACTER } from '@/core/identity'
import { collection, newId } from '@/core/storage'
import type { Letter } from '../types'
import type { LettersRepo } from './repo'

const DAY = 86_400_000
/** 範例：示例角色寄來的一封，還沒拆。 */
const samples = (): Letter[] => [{
  id: 'l1', from: SAMPLE_CHARACTER, to: 'me', title: '给收到信的你', envelope: 'cream', stamp: 'moon', sheet: { paper: 'plain', tape: 'none' }, writtenAt: Date.now() - 3 * DAY, arriveAt: Date.now() - 5 * 3_600_000, delivered: true, sample: true,
  body: '展信好。\n写这封信的时候是晚上，窗外有一点风。你大概已经睡了，手机屏幕暗着，我就没有发消息吵你。\n有些话打字太快了，发出去就过去了，所以想试试看写信。==慢一点到，也没关系。==\n你最近总说时间不够用。那这封信就当作我偷来的几分钟，读的时候什么都不用做，坐着就好。\n~~其实还想说~~ 下次见面再说。\n\n记得吃饭。\n他',
}]
const letters = collection<Letter>('letters', samples(), () => undefined)
const changed = (): void => emit('letters:changed', undefined)

const repo: LettersRepo = {
  list: async () => (await letters.list()).slice().sort((a, b) => b.writtenAt - a.writtenAt),
  get: async (id) => (await letters.list()).find((x) => x.id === id),
  async send(letter) {
    const row: Letter = { ...letter, id: newId(), writtenAt: Date.now() }
    await letters.update((rows) => { rows.push(row) })
    changed()
    return row
  },
  async update(id, patch) {
    await letters.update((rows) => { const row = rows.find((x) => x.id === id); if (row) Object.assign(row, patch) })
    changed()
  },
  async remove(id) {
    await letters.update((rows) => { const i = rows.findIndex((x) => x.id === id); if (i >= 0) rows.splice(i, 1) })
    changed()
  },
}
export default repo
