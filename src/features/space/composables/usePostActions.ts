// 對一則動態能做的事，三個畫面共用：喜歡、置頂、叫路人來、拿去跟角色聊、刪掉、不看這個人。
import { ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, loadRepo, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { toCard } from '../logic/describe'
import { gather, spaceRepo } from '../logic/life'
import type { SpacePost } from '../types'

export function usePostActions() {
  const { t } = useI18n()
  const router = useRouter()
  /** 正在對哪一則做事。 */
  const target = shallowRef<SpacePost>()
  const menu = ref(false)
  const sharing = ref(false)
  const removing = ref(false)
  const blocking = ref(false)

  function open(post: SpacePost, panel = menu): void {
    target.value = post
    panel.value = true
  }
  async function run(work: () => Promise<unknown>, done?: string): Promise<void> {
    menu.value = false
    try {
      await work()
      if (done) showToast(done)
    } catch (err) {
      console.warn('[space] action failed', err)
      showToast(t('common.error'), 'error')
    }
  }
  const like = (post: SpacePost): Promise<void> => run(async () => (await spaceRepo()).toggleLike(post.id))
  const pin = (): Promise<void> => run(async () => (await spaceRepo()).togglePin(target.value!.id))
  const remove = (): Promise<void> => run(async () => (await spaceRepo()).remove(target.value!.id), t('space.removed'))
  const block = (id: string): Promise<void> => run(async () => (await spaceRepo()).block(id), t('space.blocked'))
  async function call(): Promise<void> {
    menu.value = false
    showToast(t('space.calling'))
    await gather(target.value!.id).catch((err) => { console.warn('[space] passers failed', err); showToast(t('space.noPassers'), 'error') })
  }
  /** 帶去和這位角色的對話，一進去他就會回。 */
  const shareTo = (characterId: string): Promise<void> => run(async () => {
    const chat = await loadRepo<{ shareTo(id: string, card: ShareCard): Promise<string> }>('chat')
    const id = await chat.shareTo(characterId, toCard(target.value!))
    await router.push(featureRoute('chat', 'room', { id, ask: '1' }))
  })
  return {
    target, menu, sharing, removing, blocking, like, pin, remove, block, call, shareTo,
    openMenu: (p: SpacePost) => open(p), openShare: (p: SpacePost) => open(p, sharing),
  }
}
export type PostActions = ReturnType<typeof usePostActions>
