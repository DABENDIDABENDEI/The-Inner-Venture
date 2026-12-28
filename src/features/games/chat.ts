// 小遊戲和聊天：他記得你們最近下過什麼棋、哪一局還沒下完；可以在聊天裡邀你下棋；戰績可以分享。
import { emit } from '@/core/events'
import { loadRepo, type ChatExtension } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { rememberCompanion } from '@/core/identity'
import { wording } from '@/core/wording'
import type { GamesRepo } from './data/repo'
import { BOARD_IDS, type BoardId } from './logic/boards'
import { endText } from './logic/moments'
import type { Match } from './types'

const DAYS = 3 * 86_400_000
const RECENT = 4
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`games.${key}`, args)
const nameOf = (game: BoardId): string => t(`list.${game}.name`)
const games = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')

function line(m: Match, user: string): string {
  const args = { game: nameOf(m.game), time: formatDateTime(new Date(m.at)) }
  return m.end ? t('links.done', { ...args, result: endText(m, user) }) : t('links.open', args)
}

export const chat: ChatExtension = {
  knows: [{
    id: 'matches', label: 'games.links.matches', short: 'games.links.matchesShort', icon: 'gamepad', defaultOn: true,
    build: async ({ characterId, userName: user }) => {
      const mine = characterId ? (await (await games()).matches()).filter((m) => m.characterId === characterId && m.moves.length + Number(!!m.end) && Date.now() - m.at < DAYS) : []
      return mine.length ? [wording('games.links.matchesText', { user }), ...mine.slice(0, RECENT).map((m) => line(m, user))].join('\n') : ''
    },
  }],
  shares: [{
    id: 'match', label: 'games.links.share', icon: 'gamepad',
    list: async ({ userName: user }) => (await (await games()).matches()).filter((m) => m.end).slice(0, 20).map((m) => ({
      title: t('links.card', { game: nameOf(m.game), name: m.name }), note: endText(m, user),
      text: t('links.shareText', { game: nameOf(m.game), name: m.name, result: endText(m, user) }),
      link: { feature: 'games', screen: 'board', query: { game: m.game } },
    })),
  }],
  actions: [{
    tag: 'play', label: 'games.links.invite', short: 'games.links.inviteShort', icon: 'gamepad', guide: 'games.links.inviteGuide', defaultOn: true,
    // 只發通知，不會自己開局：可能正在和別人下同一種棋。
    run: async (text, { characterId, charName }) => {
      const game = BOARD_IDS.find((id) => text.includes(nameOf(id)) || text.toLowerCase().includes(id))
      if (!characterId || !game) return
      rememberCompanion('games', characterId)
      emit('notice:new', { from: 'games', text: t('notice.invite', { name: charName, game: nameOf(game) }) })
    },
  }],
}
