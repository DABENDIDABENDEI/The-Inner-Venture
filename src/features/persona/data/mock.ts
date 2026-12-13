import type { PersonaRepo } from './repo'
import type { Persona } from '../types'

const items: Persona[] = [
  { id: 'u1', name: '波斯小猫猫', seed: 4, nickname: '小猫', bio: '上班族，喜欢下雨天和深夜的歌。容易失眠，养了一只暹罗。' },
  { id: 'u2', name: '画画的我', seed: 2, nickname: '老师', bio: '周末在画室教小朋友画画，喜欢水彩。' },
]
let activeId = 'u1'

const repo: PersonaRepo = {
  async list() { return { items: items.map((p) => ({ ...p })), activeId } },
  async save(input) {
    const old = input.id ? items.find((x) => x.id === input.id) : undefined
    if (old) {
      Object.assign(old, input)
      return { ...old }
    }
    const p: Persona = { ...input, id: `u${Date.now()}` }
    items.push(p)
    return { ...p }
  },
  async setActive(id) { activeId = id },
  async remove(id) {
    const i = items.findIndex((x) => x.id === id)
    if (i >= 0 && items.length > 1) items.splice(i, 1)
    if (activeId === id) activeId = items[0].id
  },
}

export default repo
