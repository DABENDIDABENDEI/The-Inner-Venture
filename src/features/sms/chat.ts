// 短信和聊天：聊天時他知道你們最近傳過什麼短信、有沒有被拉黑，也可以從聊天裡發一條短信給你。
import type { ChatExtension } from '@/core/feature'
import { wording } from '@/core/wording'
import { receive, smsRepo } from './logic/engine'
import { clip, toTexts } from './logic/voice'

const DAYS = 3 * 86_400_000
const RECENT = 6

export const chat: ChatExtension = {
  knows: [{
    id: 'recent', label: 'sms.links.recent', short: 'sms.links.recentShort', icon: 'sms', defaultOn: true, solo: true,
    build: async ({ characterId, charName, userName: user }) => {
      const found = characterId ? await (await smsRepo()).getThread(characterId) : undefined
      if (!found) return ''
      const lines = found.messages.filter((m) => m.from !== 'event' && !m.sample && Date.now() - m.at < DAYS).slice(-RECENT)
      return [
        ...(lines.length ? [wording('sms.links.recentText', { user }), ...lines.map((m) => `${m.from === 'me' ? user : charName}：${clip(m.text)}`)] : []),
        ...(found.thread.blockedAt ? [wording('sms.links.blockedText', { user })] : []),
      ].join('\n')
    },
  }],
  actions: [{
    tag: 'sms', label: 'sms.links.send', short: 'sms.links.sendShort', icon: 'sms', guide: 'sms.links.sendGuide', defaultOn: true,
    run: async (text, { characterId, charName }) => { if (characterId) await receive(characterId, toTexts(text, charName), { quiet: true }) },
  }],
}
