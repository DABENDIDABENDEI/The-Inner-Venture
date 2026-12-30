// 信件和聊天：他記得你們通過的信、知道自己寄的信到了沒；聊天中就能寫一封，定好哪天送到。
import type { ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { mailHere, onTheWay, readSaid, shareLetters } from './logic/link'
import { lettersRepo } from './logic/post'
import { past, stamp } from './logic/write'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`letters.links.${key}`, args)

export const chat: ChatExtension = {
  knows: [{
    id: 'letters', label: 'letters.links.know', short: 'letters.links.knowShort', icon: 'mail', defaultOn: true, solo: true,
    build: async ({ characterId, userName }) => {
      if (!characterId) return ''
      const text = past(await (await lettersRepo()).list(), characterId, userName, 260)
      return text ? `${t('knowText', { user: userName })}\n${text}` : ''
    },
  }],
  shares: [{ id: 'letter', label: 'letters.links.share', icon: 'mail', list: ({ characterId }) => shareLetters(characterId) }],
  actions: [{
    tag: 'letter', label: 'letters.links.write', short: 'letters.links.writeShort', icon: 'mail', guide: 'letters.links.writeGuide', defaultOn: true, group: 'never', about: 'letters',
    state: ({ characterId, userName }) => onTheWay(characterId, userName),
    run: async (text, ctx) => {
      const sent = await mailHere(readSaid(text), ctx)
      return sent ? t('sent', { at: stamp(sent.arriveAt) }) : false
    },
  }],
}
