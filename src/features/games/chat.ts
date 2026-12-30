// 小遊戲和聊天：他記得你們最近玩過什麼、哪一局還沒結束；可以在聊天裡邀你玩；結果可以分享。
import { emit } from '@/core/events'
import { loadRepo, type ChatExtension, type ShareCard } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { rememberCompanion } from '@/core/identity'
import { wording } from '@/core/wording'
import type { GamesRepo } from './data/repo'
import { BOARD_IDS } from './logic/boards'
import { isBoard } from './logic/match'
import { endText } from './logic/moments'
import { answerOf, resultText, WORD_IDS } from './logic/round'
import type { GameId, Match, Round } from './types'

const DAYS = 3 * 86_400_000
const RECENT = 4
/** 真心話帶上最後幾句，他才記得你們說過什麼。 */
const TRUTHS = 8
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
const nameOf = (game: GameId): string => t(`list.${game}.name`)
const games = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')
const isMatch = (x: Match | Round): x is Match => isBoard(x.game)

function line(x: Match | Round, user: string): string {
  const args = { game: nameOf(x.game), time: formatDateTime(new Date(x.at)), user }
  if (!isMatch(x) && x.game === 'truth') return [t('links.truth', args), ...x.talk.slice(-TRUTHS).map((l) => `  ${l.from === 'me' ? user : t('round.you')}：${l.text}`)].join('\n')
  if (!x.end) return t('links.open', args)
  if (isMatch(x)) return t('links.done', { ...args, result: endText(x, user) })
  return answerOf(x) ? t('links.word', { ...args, word: answerOf(x), result: resultText(x, user) }) : t('links.done', { ...args, result: resultText(x, user) })
}
/** 棋局和其他遊戲，最近玩的在前面。 */
async function played(): Promise<(Match | Round)[]> {
  const repo = await games()
  const [matches, rounds] = await Promise.all([repo.matches(), repo.rounds()])
  const begun = [...matches.filter((m) => m.moves.length || m.end), ...rounds.filter((r) => r.used || r.end)]
  return begun.sort((a, b) => b.at - a.at)
}
function card(x: Match | Round, user: string): ShareCard {
  const result = isMatch(x) ? endText(x, user) : resultText(x, user, x.name)
  const args = { game: nameOf(x.game), name: x.name, result }
  return { title: t('links.card', args), note: result, text: t('links.shareText', args), link: isMatch(x) ? { feature: 'games', screen: 'board', query: { game: x.game } } : { feature: 'games', screen: x.game } }
}

export const chat: ChatExtension = {
  knows: [{
    id: 'matches', label: 'games.links.matches', short: 'games.links.matchesShort', icon: 'gamepad', defaultOn: true, solo: true,
    build: async ({ characterId, userName: user }) => {
      const mine = characterId ? (await played()).filter((x) => x.characterId === characterId && Date.now() - x.at < DAYS) : []
      return mine.length ? [wording('games.links.matchesText', { user }), ...mine.slice(0, RECENT).map((x) => line(x, user))].join('\n') : ''
    },
  }],
  shares: [{
    id: 'match', label: 'games.links.share', icon: 'gamepad',
    list: async ({ userName: user }) => (await played()).filter((x) => x.end).slice(0, 20).map((x) => card(x, user)),
  }],
  actions: [{
    tag: 'play', label: 'games.links.invite', short: 'games.links.inviteShort', icon: 'gamepad', guide: 'games.links.inviteGuide', defaultOn: true, group: 'also',
    // 只發通知，不會自己開局：可能正在和別人玩同一種遊戲。
    run: async (text, { characterId, charName }) => {
      const game = [...BOARD_IDS, ...WORD_IDS].find((id) => text.includes(nameOf(id)) || text.toLowerCase().includes(id))
      if (!characterId || !game) return
      rememberCompanion('games', characterId)
      emit('notice:new', { from: 'games', text: t('notice.invite', { name: charName, game: nameOf(game) }) })
    },
  }],
}
