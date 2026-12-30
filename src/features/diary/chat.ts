// 交換日記和聊天：他記得日記裡寫過什麼、知道日記本在誰那裡；在他那裡時，聊天中就能寫完還給你，也可以由他開一本。
import type { ChatExtension, InboxItem } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import { sharePages, stateText, writeHere } from './logic/link'
import { diaryRepo } from './logic/flow'
import { known, pageText } from './logic/write'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`diary.links.${key}`, args)

export const chat: ChatExtension = {
  knows: [{
    id: 'pages', label: 'diary.links.pages', short: 'diary.links.pagesShort', icon: 'diary', defaultOn: true, solo: true,
    build: async ({ characterId, userName }) => {
      if (!characterId) return ''
      const rows = known(await (await diaryRepo()).pages(characterId)).slice(-3)
      return rows.length ? `${t('pagesText', { user: userName })}\n${rows.map((p) => pageText(p, userName, 260)).join('\n\n')}` : ''
    },
  }],
  invites: [{
    id: 'write', label: 'diary.links.together', icon: 'diary',
    // 日記本在他那裡時輪不到你寫，就不邀。
    card: async ({ characterId }, note) => {
      const book = characterId && await (await diaryRepo()).book(characterId)
      if (!characterId || (book && book.holder === 'him')) return
      return { title: t('together'), ...(note ? { note } : {}), text: t('together'), link: { feature: 'diary', screen: 'book', query: { with: characterId } } }
    },
    accept: async ({ characterId }) => { if (characterId) await (await diaryRepo()).start(characterId) },
  }],
  now: [{
    id: 'turn',
    build: async ({ characterId }) => {
      const found = (await (await diaryRepo()).books()).find((x) => x.book.id === characterId)
      if (!found || found.book.sample || (found.book.holder === 'him' && !found.unread)) return
      return { icon: 'diary', text: t(found.unread ? 'barNew' : 'barTurn'), link: { feature: 'diary', screen: 'book', query: { with: characterId! } } }
    },
  }],
  shares: [{ id: 'page', label: 'diary.links.share', icon: 'diary', list: ({ characterId }) => sharePages(characterId) }],
  actions: [{
    tag: 'diary', label: 'diary.links.write', short: 'diary.links.writeShort', icon: 'diary', guide: 'diary.links.writeGuide', defaultOn: true, group: 'never', about: 'pages',
    state: ({ characterId, userName }) => stateText(characterId, userName),
    run: (text, ctx) => writeHere(text, ctx),
  }],
}

/** 他寫好了、你還沒翻開的。 */
export async function inbox(): Promise<InboxItem[]> {
  const [books, cards] = await Promise.all([diaryRepo().then((r) => r.books()), listCharacters()])
  return books.filter((x) => x.unread).map(({ book, last, unread }) => {
    const him = cards.find((c) => c.id === book.id)
    return { id: book.id, name: him?.name ?? i18n.global.t('diary.name'), seed: him?.seed, avatarId: him?.avatarId, text: t('barNew'), at: last?.at ?? 0, count: unread, link: { feature: 'diary', screen: 'book', query: { with: book.id } } }
  })
}
