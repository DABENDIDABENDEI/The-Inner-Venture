// 他可以把事情記進自己的備忘錄，之後打開他的手機就看得到。
import { loadRepo, type ChatExtension } from '@/core/feature'
import type { HisPhoneRepo } from './data/repo'

export const chat: ChatExtension = {
  actions: [{
    tag: 'memo', label: 'his-phone.links.memo', short: 'his-phone.links.memoShort', icon: 'paste', guide: 'his-phone.links.memoGuide', defaultOn: true,
    run: async (text, { characterId }) => {
      const [title, ...body] = text.split('\n')
      if (characterId) await (await loadRepo<HisPhoneRepo>('his-phone')).addMemo(characterId, title.slice(0, 40), body.join('\n').trim())
    },
  }],
}
