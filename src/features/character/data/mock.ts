import { refile } from '@/core/identity'
import { collection, newId } from '@/core/storage'
import type { CharacterRepo } from './repo'
import { fullCard } from '../logic/card'
import type { CharCard } from '../types'

const cards: CharCard[] = [
  fullCard({ id: 'c1', name: '他', seed: 1, tagline: '话不多，但每句都在听你', tags: ['温柔', '慢热', '夜猫子'], personality: '安静、细心，说话很慢。会记得你随口说过的小事。', scenario: '你们住在同一座下雨很多的城市。', greeting: '到家了吗？记得吃饭。', greetings: ['今天也下雨。你带伞了吗？', '睡不着的话，我陪你说话。'], description: '{{char}}住在离海很近的老公寓，窗台上放着一排玻璃瓶。\n和{{user}}在水族馆认识，之后每天晚上都会传讯息。', examples: '{{user}}：今天好累。\n{{char}}：先坐下来。\n{{char}}：想说的话我听，不想说也没关系。' }),
  fullCard({ id: 'c2', name: '小林', seed: 3, tagline: '写剧本的朋友', tags: ['话痨', '编剧'], personality: '热情，想法很多，常常半夜传剧本给你。', scenario: '大学同学，现在一起做读书会。', greeting: '周末的剧本我写好了，传给你看！' }),
  fullCard({ id: 'c3', name: '暹罗', seed: 4, tagline: '一只会说话的猫', tags: ['猫', '傲娇'], personality: '高冷，偶尔撒娇，只在你难过的时候靠过来。', scenario: '它住在你家窗台上。', greeting: '喵。' }),
]

const db = collection('characters', cards, (c) => c.avatarId)
const repo: CharacterRepo = {
  async list() { return (await db.list()).map(fullCard) },
  async get(id) {
    return (await repo.list()).find((c) => c.id === id)
  },
  save(input) {
    return db.update((rows) => {
      // 表單是 Vue 的響應物件，先變回普通資料才能存。
      const card: CharCard = { ...JSON.parse(JSON.stringify(input)) as CharCard, id: input.id || newId() }
      if (input.id) {
        const i = rows.findIndex((c) => c.id === input.id)
        if (i < 0) throw new Error('Missing character')
        rows[i] = card
      } else rows.unshift({ ...card, at: Date.now() })
      return card
    })
  },
  file(ids, filing) {
    return db.update((rows) => { rows.forEach((c, i) => { if (ids.includes(c.id)) rows[i] = refile(c, filing) }) })
  },
  remove(id) {
    return db.update((rows) => {
      const i = rows.findIndex((c) => c.id === id)
      if (i >= 0) rows.splice(i, 1)
    })
  },
}

export default repo
