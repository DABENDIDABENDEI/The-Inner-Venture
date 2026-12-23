// 請 AI 把最近的聊天整理成「他記得的事」，下次聊天會一起帶上。
import { i18n } from '@/core/i18n'
import { callMe, getMe } from '@/core/identity'
import { askOnce, historyLine } from '@/core/prompt'
import type { ThreadDetail } from '../data/repo'

const RECENT = 80

export async function summarize({ contact, messages }: ThreadDetail): Promise<string> {
  const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`chat.memory.${key}`, args)
  const user = callMe(await getMe(contact.personaId))
  const lines = messages.slice(-RECENT).map((m) => `${m.from === 'me' ? user : contact.name}：${historyLine(m).content}`)
  const old = contact.memory?.trim()
  return (await askOnce(t('system', { char: contact.name, user }), [old && `${t('old')}\n${old}`, `${t('recent')}\n${lines.join('\n')}`].filter(Boolean).join('\n\n'))).trim()
}
