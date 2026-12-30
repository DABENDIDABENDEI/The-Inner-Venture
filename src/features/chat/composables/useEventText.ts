// 「你拍了拍小林」這種小字：me 寫成「你」，角色照群暱稱或備註名。
import type { TalkEvent } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMember, eventNames } from '@/core/prompt'
import type { ChatContact } from '../types'
import { whoIs } from '../logic/group'

export function useEventText() {
  const { t } = useI18n()
  return (contact: ChatContact | undefined, event: TalkEvent): string => {
    const nameOf = (id?: string): string => {
      if (!id) return ''
      if (id === 'me') return t('chat.events.me')
      return contact?.members ? callMember(whoIs(contact, id)) : contact?.name ?? ''
    }
    const names = eventNames(event, nameOf)
    return t(`chat.events.${event.kind}`, event.by && event.by === event.to ? { ...names, to: t('chat.events.self') } : names)
  }
}
