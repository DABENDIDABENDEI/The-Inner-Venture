// 錢包和聊天：「＋」裡的一格、對話裡的卡片、角色能做的和記得的、還沒拆的提醒。
import type { ChatExtension, InboxItem } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import { acts, gaveText } from './logic/acts'
import { isGiftOf, waitingFor } from './logic/deals'
import { walletRepo } from './logic/flow'
import { giftCard, iconOf, thing } from './logic/words'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`wallet.${key}`, args)
const HOUR = 3_600_000
const linkTo = (id: string) => ({ feature: 'wallet', screen: 'home', query: { deal: id } })

export const chat: ChatExtension = {
  knows: [{ id: 'gifts', label: 'wallet.links.know', short: 'wallet.links.knowShort', icon: 'gift', defaultOn: true, solo: true, build: gaveText }],
  actions: acts,
  sheets: [{ id: 'send', label: 'wallet.links.sheet', icon: 'packet', component: () => import('./components/SendSheet.vue') }],
  cards: [{ id: 'deal', component: () => import('./components/DealCard.vue') }],
  // 剛發的就在眼前，過一陣子還沒拆才提醒。
  now: [{
    id: 'waiting',
    build: async ({ chatId, characterId }) => {
      const d = waitingFor(await (await walletRepo()).deals(), 'me', chatId).find((x) => x.from === characterId && !x.sample && Date.now() - x.at > HOUR)
      return d && { icon: iconOf(d), text: `${t(`thing.${d.kind}Plain`)} ${t('home.way')}`, link: linkTo(d.id) }
    },
  }],
  shares: [{
    id: 'gift', label: 'wallet.links.share', icon: 'gift',
    list: async ({ userName }) => {
      const [deals, cards] = await Promise.all([(await walletRepo()).deals(), listCharacters()])
      return deals.filter((d) => isGiftOf(d, 'me')).map((d) => giftCard(d, userName, cards.find((c) => c.id === (d.ask ? d.to : d.from))?.name ?? t('gone')))
    },
  }],
}

/** 訂好時間、剛送到還沒拆的禮物。聊天裡直接發的已經算在未讀訊息裡。 */
export async function inbox(): Promise<InboxItem[]> {
  const [deals, cards] = await Promise.all([(await walletRepo()).deals(), listCharacters()])
  return waitingFor(deals, 'me').filter((d) => d.sample || d.arrived).map((d) => {
    const him = cards.find((c) => c.id === d.from)
    return { id: d.id, name: him?.name ?? t('name'), seed: him?.seed, avatarId: him?.avatarId, text: `${thing({ kind: d.kind })} ${t('home.way')}`, at: d.dueAt ?? d.at, link: linkTo(d.id) }
  })
}
