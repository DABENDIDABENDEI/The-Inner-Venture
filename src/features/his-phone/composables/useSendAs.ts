// 用他的手機發訊息。別人：對方回一句，存在他手機裡。你們都在的群聊：真的寫進群裡，其他成員接話。兩種他都會發現。
import { emit } from '@/core/events'
import { useI18n } from '@/core/i18n'
import type { CharacterSummary } from '@/core/identity'
import { wording } from '@/core/wording'
import { showToast } from '@/ui'
import { sayInGroup } from '../data/ours'
import { phoneRepo } from '../logic/refresh'
import { answerAs } from '../logic/reply'
import { sentAs } from '../logic/session'
import type { ChatLog } from '../types'

export function useSendAs(owner: string, who: () => CharacterSummary | undefined, logs: () => ChatLog[], load: () => Promise<void>) {
  const { t } = useI18n()
  const find = (id: string): ChatLog | undefined => logs().find((c) => c.id === id)

  async function inGroup({ id, name }: ChatLog, text: string): Promise<void> {
    await sayInGroup(owner, id, text)
    sentAs(owner, t('his-phone.seen.sent', { name, text }))
    emit('companion:cue', { characterId: owner, chatId: id, sure: true, about: wording('his-phone.ai.inGroup', { char: who()?.name ?? '', text }) })
  }
  async function toOther(id: string, text: string): Promise<boolean> {
    const repo = await phoneRepo()
    await repo.addLine(owner, id, text, true)
    await load()
    const chat = find(id)
    if (!chat) return false
    sentAs(owner, t('his-phone.seen.sent', { name: chat.name, text }))
    const reply = await answerAs(owner, chat)
    if (reply) await repo.addLine(owner, id, reply, false)
    await load()
    return true
  }
  /** false：沒送出去，字還給你。 */
  return async (id: string, text: string): Promise<boolean> => {
    const chat = find(id)
    try {
      if (!chat?.group) return await toOther(id, text)
      await inGroup(chat, text)
    } catch { showToast(t('his-phone.chats.failed'), 'error') }
    return true
  }
}
