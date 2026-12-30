// 小遊戲和聊天：他記得你們最近玩過什麼、哪一局還沒結束；可以互相邀請；結果可以分享。
import { loadRepo, type ChatExtension, type FeatureLink, type InviteDef, type ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { rememberCompanion } from '@/core/identity'
import { wording } from '@/core/wording'
import type { GamesRepo } from './data/repo'
import { BOARD_IDS } from './logic/boards'
import { isMatch, lineOf, nameOf, turnOf } from './logic/lines'
import { isBoard } from './logic/match'
import { endText } from './logic/moments'
import { resultText, WORD_IDS } from './logic/round'
import type { GameId, Match, Round } from './types'

const DAYS = 3 * 86_400_000
const RECENT = 4
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
const games = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')
const linkTo = (game: GameId, query: Record<string, string> = {}): FeatureLink => (isBoard(game) ? { feature: 'games', screen: 'board', query: { game, ...query } } : { feature: 'games', screen: game, query })

/** 棋局和其他遊戲，最近玩的在前面。 */
async function played(): Promise<(Match | Round)[]> {
  const repo = await games()
  const [matches, rounds] = await Promise.all([repo.matches(), repo.rounds()])
  const begun = [...matches.filter((m) => m.moves.length || m.end), ...rounds.filter((r) => r.used || r.end)]
  return begun.sort((a, b) => b.at - a.at)
}
/** 這幾天和這位角色玩的。 */
const withHim = async (id?: string): Promise<(Match | Round)[]> => (id ? (await played()).filter((x) => x.characterId === id && Date.now() - x.at < DAYS) : [])
function card(x: Match | Round, user: string): ShareCard {
  const result = isMatch(x) ? endText(x, user) : resultText(x, user, x.name)
  const args = { game: nameOf(x.game), name: x.name, result }
  return { title: t('links.card', args), note: result, text: t('links.shareText', args), link: linkTo(x.game) }
}
const ICONS: Partial<Record<GameId, string>> = { gomoku: 'gomoku', xiangqi: 'xiangqi', checkers: 'checkers', jungle: 'paw', guess: 'search', draw: 'edit', twenty: 'question', truth: 'chat-spark' }
const invite = (game: GameId): InviteDef => ({
  id: game, label: `games.list.${game}.name`, icon: ICONS[game] ?? 'gamepad',
  card: async ({ characterId }, note) => ({ title: nameOf(game), ...(note ? { note } : {}), text: t('links.play', { game: nameOf(game) }), link: linkTo(game, characterId ? { with: characterId } : {}) }),
  accept: async ({ characterId }) => { if (characterId) rememberCompanion('games', characterId) },
})

export const chat: ChatExtension = {
  knows: [{
    id: 'matches', label: 'games.links.matches', short: 'games.links.matchesShort', icon: 'gamepad', defaultOn: true, solo: true,
    build: async ({ characterId, userName: user }) => {
      const mine = await withHim(characterId)
      return mine.length ? [wording('games.links.matchesText', { user }), ...mine.slice(0, RECENT).map((x) => lineOf(x, user))].join('\n') : ''
    },
  }],
  shares: [{
    id: 'match', label: 'games.links.share', icon: 'gamepad',
    list: async ({ userName: user }) => (await played()).filter((x) => x.end).slice(0, 20).map((x) => card(x, user)),
  }],
  invites: [...BOARD_IDS, ...WORD_IDS].map(invite),
  now: [{
    id: 'open',
    build: async ({ characterId }) => {
      const x = (await withHim(characterId)).find((m) => !m.end)
      return x && { icon: ICONS[x.game] ?? 'gamepad', text: `${nameOf(x.game)} · ${turnOf(x)}`, link: linkTo(x.game) }
    },
  }],
}
