// 角色也會收藏你說過的話，並且知道你收藏了他哪幾句。
import { loadRepo, type ChatAction, type ChatLinkContext } from '@/core/feature'
import { wording } from '@/core/wording'
import type { ChatRepo } from '../data/repo'
import { findQuoted, gistOf } from './quote'
import { MINE, starredBy, starsOf } from './stars'

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')
const CLIP = 60
const lineOf = (text: string): string => `「${text.length > CLIP ? `${text.slice(0, CLIP)}…` : text}」`
/** 告訴他幾句：你收藏的、他自己收藏過的。 */
const TOLD = 3
const OWN = 8

/** 你收藏了他說的哪幾句，最近的在前。 */
export async function starredLines({ chatId, userName: user }: ChatLinkContext): Promise<string> {
  const found = await (await repo()).getThread(chatId)
  const lines = starsOf(found?.messages ?? [], MINE).filter((m) => m.from === 'them').slice(0, TOLD).map((m) => lineOf(gistOf(m)))
  return lines.length ? wording('chat.star.knowText', { user, text: lines.join('') }) : ''
}

export const starAct: ChatAction = {
  tag: 'star', label: 'chat.star.link', short: 'chat.star.short', icon: 'star', guide: 'chat.star.guide', defaultOn: true, group: 'also',
  state: async ({ chatId, characterId }) => {
    if (!characterId) return ''
    const own = starsOf((await (await repo()).getThread(chatId))?.messages ?? [], characterId).slice(0, OWN)
    return own.length ? wording('chat.star.state', { text: own.map((m) => lineOf(gistOf(m))).join('') }) : ''
  },
  /** 只收藏你說的；找不到那句、或已經收藏過就不算。 */
  run: async (text, { chatId, characterId }) => {
    if (!characterId) return false
    const r = await repo()
    const said = (await r.getThread(chatId))?.messages.filter((m) => m.from === 'me') ?? []
    const found = findQuoted(said, text)
    if (!found || starredBy(found, characterId)) return false
    await r.star(chatId, found.id, characterId, true)
  },
}
