import { collection, newId, readSetting, writeSetting } from '@/core/storage'
import type { PersonaRepo } from './repo'
import type { Persona } from '../types'

const items: Persona[] = [
  { id: 'u1', name: '波斯小猫猫', seed: 4, nickname: '小猫', bio: '上班族，喜欢下雨天和深夜的歌。容易失眠，养了一只暹罗。' },
  { id: 'u2', name: '画画的我', seed: 2, nickname: '老师', bio: '周末在画室教小朋友画画，喜欢水彩。' },
]
const db = collection('personas', items, (p) => p.avatarId)
const KEY = 'persona.active'

const repo: PersonaRepo = {
  async list() {
    const rows = await db.list()
    const saved = readSetting(KEY, 'u1')
    return { items: rows, activeId: rows.some((p) => p.id === saved) ? saved : rows[0].id }
  },
  save(input) {
    return db.update((rows) => {
      const p: Persona = { ...input, id: input.id || newId() }
      const i = rows.findIndex((x) => x.id === p.id)
      if (i >= 0) rows[i] = p
      else rows.push(p)
      return p
    })
  },
  async setActive(id) { writeSetting(KEY, id) },
  remove(id) {
    return db.update((rows) => {
      const i = rows.findIndex((x) => x.id === id)
      if (i >= 0 && rows.length > 1) rows.splice(i, 1)
    })
  },
}

export default repo
