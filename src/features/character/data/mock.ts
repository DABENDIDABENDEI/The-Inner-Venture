import type { CharacterRepo } from './repo'
import type { CharCard } from '../types'

const cards: CharCard[] = [
  { id: 'c1', name: '他', seed: 4, tagline: '话不多，但每句都在听你', tags: ['温柔', '慢热', '夜猫子'], personality: '安静、细心，说话很慢。会记得你随口说过的小事。', scenario: '你们住在同一座下雨很多的城市。', greeting: '到家了吗？记得吃饭。' },
  { id: 'c2', name: '小林', seed: 1, tagline: '写剧本的朋友', tags: ['话痨', '编剧'], personality: '热情，想法很多，常常半夜传剧本给你。', scenario: '大学同学，现在一起做读书会。', greeting: '周末的剧本我写好了，传给你看！' },
  { id: 'c3', name: '暹罗', seed: 5, tagline: '一只会说话的猫', tags: ['猫', '傲娇'], personality: '高冷，偶尔撒娇，只在你难过的时候靠过来。', scenario: '它住在你家窗台上。', greeting: '喵。' },
]

const repo: CharacterRepo = {
  async list() { return cards.map((c) => ({ ...c, tags: [...c.tags] })) },
  async get(id) {
    const c = cards.find((x) => x.id === id)
    return c && { ...c, tags: [...c.tags] }
  },
  async save(input) {
    const old = input.id ? cards.find((x) => x.id === input.id) : undefined
    if (old) {
      Object.assign(old, input)
      return { ...old }
    }
    const c: CharCard = { ...input, id: `c${Date.now()}` }
    cards.unshift(c)
    return { ...c }
  },
  async remove(id) {
    const i = cards.findIndex((x) => x.id === id)
    if (i >= 0) cards.splice(i, 1)
  },
}

export default repo
