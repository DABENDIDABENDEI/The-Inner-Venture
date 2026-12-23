import { collection, newId } from '@/core/storage'
import type { NotesRepo } from './repo'
import type { Note } from '../types'

const day = (n: number): number => Date.now() - n * 86_400_000
const notes: Note[] = [
  { id: 'n1', title: '下雨的晚上', body: '雨一直下。听着他推荐的歌，半睡半醒，想着他。\n明天要早点起来，可是现在一点也不想睡。', mood: 'rainy', whisper: 'half asleep,\nthinking of you', date: '12.08', updatedAt: day(0) },
  { id: 'n2', title: '水族馆', body: '他说水母看起来像在睡觉。我觉得它们在做梦。', mood: 'cloudy', whisper: 'jellyfish dreams', date: '12.06', updatedAt: day(2) },
  { id: 'n3', title: '四点四十四', body: '又在凌晨醒来。窗外很安静，只有路灯。', mood: 'starry', whisper: 'awake at 4:44', date: '12.03', updatedAt: day(5) },
  { id: 'n4', title: '晴天', body: '难得出太阳，把被子晒了。下午一起去散步。', mood: 'sunny', whisper: 'a little sun', date: '11.29', updatedAt: day(9) },
]

const stamp = (): string => {
  const d = new Date()
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

const db = collection('notes', notes, () => undefined)

const repo: NotesRepo = {
  async list() { return (await db.list()).sort((a, b) => b.updatedAt - a.updatedAt) },
  async get(id) { return (await db.list()).find((x) => x.id === id) },
  save(input) {
    return db.update((rows) => {
      const old = input.id ? rows.find((x) => x.id === input.id) : undefined
      if (old) return Object.assign(old, input, { updatedAt: Date.now() })
      const n: Note = { ...input, id: newId(), date: stamp(), updatedAt: Date.now() }
      rows.unshift(n)
      return n
    })
  },
  remove: (id) => db.update((rows) => {
    const i = rows.findIndex((x) => x.id === id)
    if (i >= 0) rows.splice(i, 1)
  }),
}

export default repo
