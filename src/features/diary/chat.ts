// 交換日記和聊天：他記得日記裡寫過什麼、知道日記本在誰那裡；在他那裡時，聊天中就能寫完還給你，也可以由他開一本。
import type { ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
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
  shares: [{ id: 'page', label: 'diary.links.share', icon: 'diary', list: ({ characterId }) => sharePages(characterId) }],
  actions: [{
    tag: 'diary', label: 'diary.links.write', short: 'diary.links.writeShort', icon: 'diary', guide: 'diary.links.writeGuide', defaultOn: true, group: 'never', about: 'pages',
    state: ({ characterId, userName }) => stateText(characterId, userName),
    run: (text, ctx) => writeHere(text, ctx),
  }],
}
