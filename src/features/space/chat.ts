// 空間和聊天：他可以自己發動態，知道你最近發了什麼、誰在底下留言，也記得自己發過什麼；動態可以拿去聊天裡給他看。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { SpaceRepo } from './data/repo'
import { clip, describe, toCard } from './logic/describe'
import { asOf } from './logic/flow'
import { addHisPost } from './logic/life'
import { isMine } from './logic/news'
import type { SpacePost } from './types'

const DAYS = 3 * 86_400_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`space.links.${key}`, args)
const seen = async (): Promise<SpacePost[]> => asOf(await (await loadRepo<SpaceRepo>('space')).feed(), Date.now())
/** 範例動態沒有 at，不算是真的發過的。 */
const recent = (p: SpacePost): boolean => !!p.at && Date.now() - p.at < DAYS

/** 你的動態，連同路人說了什麼。 */
function mineLine(p: SpacePost): string {
  const said = p.comments.filter((c) => c.author === 'passer').slice(-2).map((c) => t('passerSaid', { name: c.who.name, text: clip(c.text, 40) }))
  return [`「${clip(describe(p), 200)}」`, ...said].join('\n')
}

export const chat: ChatExtension = {
  knows: [{
    id: 'recent', label: 'space.links.recent', short: 'space.links.recentShort', icon: 'star', defaultOn: true,
    // 別的身分發的不說，那是另一個你。
    build: async ({ personaId }) => {
      const mine = (await seen()).filter((p) => p.author === 'me' && recent(p) && isMine(p, personaId ?? p.personaId ?? '')).slice(0, 3)
      return mine.length ? `${t('recentText')}\n${mine.map(mineLine).join('\n')}` : ''
    },
  }, {
    id: 'his', label: 'space.links.his', short: 'space.links.hisShort', icon: 'moon', defaultOn: true, solo: true,
    build: async ({ characterId, charName }) => {
      const his = characterId ? (await seen()).filter((p) => p.characterId === characterId && p.author === 'him' && recent(p)).slice(0, 2) : []
      return his.length ? `${t('hisText', { name: charName })}\n${his.map((p) => `「${clip(describe(p), 120)}」`).join('\n')}` : ''
    },
  }],
  shares: [{ id: 'post', label: 'space.links.share', icon: 'star', list: async () => (await seen()).slice(0, 20).map(toCard) }],
  actions: [{
    tag: 'post', label: 'space.links.post', short: 'space.links.postShort', icon: 'send', guide: 'space.links.postGuide', defaultOn: true, group: 'also',
    run: async (text, { characterId }) => { if (characterId) await addHisPost(characterId, text) },
  }],
}
