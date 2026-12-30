// 你用他的手機發訊息給別人：請 AI 扮演那個人回一句。那個人不知道是你。
import { askOnce, getCard } from '@/core/prompt'
import { cleanText } from '@/core/ai'
import { i18n } from '@/core/i18n'
import { wording } from '@/core/wording'
import type { ChatLog } from '../types'
import { stampOf } from './when'

const RECENT = 24
export async function answerAs(characterId: string, chat: ChatLog, now = Date.now()): Promise<string> {
  const card = await getCard(characterId)
  const char = card?.name ?? ''
  const lines = chat.lines.filter((l) => !l.gone).slice(-RECENT).map((l) => `${l.from === 'him' ? char : chat.name}：${l.text}`)
  const system = [
    wording('his-phone.ai.contact', { name: chat.name, char, now: stampOf(now) }),
    card?.tagline || card?.personality ? i18n.global.t('his-phone.ai.owner', { char, bio: [card.tagline, card.personality].filter(Boolean).join('；').slice(0, 400) }) : '',
  ].filter(Boolean).join('\n')
  const raw = await askOnce(system, lines.join('\n'))
  // 只收一句：把名字前綴和引號拿掉。
  return cleanText(raw.replace(new RegExp(`^\\s*${chat.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:：]`), ''), 200).replace(/^[「“"]|[」”"]$/g, '')
}
