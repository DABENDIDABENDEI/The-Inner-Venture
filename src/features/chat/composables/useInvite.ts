// 回應邀請。接受：先讓那個功能準備好（記住和誰、記到日曆），再打開；不用打開畫面的留在這裡，等他回話。拒絕：他會知道。
import type { Ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, type ChatLinkContext } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { acceptInvite, inviteName } from '@/core/links'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { answer } from '../logic/engine'
import type { ChatMessage } from '../types'

interface Room { id: Ref<string>; act: (run: (r: ChatRepo) => Promise<unknown>) => Promise<boolean> }

export function useInvite({ id, act }: Room, context: Ref<ChatLinkContext>) {
  const { t } = useI18n()
  const router = useRouter()
  return async (m: ChatMessage, yes: boolean): Promise<void> => {
    const card = m.share
    if (!card?.invite) return
    const characterId = m.who ?? context.value.characterId
    if (yes) {
      try { await acceptInvite({ ...context.value, characterId }, card) } catch (err) {
        console.warn('[chat] invite failed', err)
        return showToast(t('common.error'), 'error')
      }
    }
    const first = !card.invite.state
    if (first && !await act((r) => r.respond(id.value, m.id, yes ? 'yes' : 'no', { to: characterId, text: inviteName(card.invite!.key) || card.title }))) return
    if (yes && card.link && isUsable(card.link.feature)) await router.push(featureRoute(card.link.feature, card.link.screen, card.link.query))
    else if (first && m.from === 'them') void answer(id.value)
  }
}
