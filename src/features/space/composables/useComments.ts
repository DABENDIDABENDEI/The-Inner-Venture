// 留言：寫一句、回誰、等對方回。底部抽屜和單則動態的頁面共用。
import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { answer, spaceRepo } from '../logic/life'
import type { SpaceComment } from '../types'
import type { Space } from './useSpace'

export function useComments(id: Ref<string>, space: Space) {
  const { t } = useI18n()
  const post = computed(() => space.posts.value.find((p) => p.id === id.value))
  const draft = ref('')
  const target = shallowRef<SpaceComment>()
  /** 剛寫好的那句，畫面捲過去。 */
  const latest = ref('')
  watch(id, () => { draft.value = ''; target.value = undefined; latest.value = '' })

  async function send(): Promise<void> {
    const text = draft.value.trim()
    if (!text || !post.value) return
    const [postId, replyTo] = [id.value, target.value?.id]
    draft.value = ''
    target.value = undefined
    try {
      const [commentId] = await (await spaceRepo()).comment(postId, [{ author: 'me', personaId: space.home.value?.id || undefined, text, replyTo }])
      await space.refresh()
      latest.value = commentId
      await answer(postId, commentId)
    } catch (err) {
      console.warn('[space] reply failed', err)
      showToast(t('space.noReply'), 'error')
    }
  }
  async function remove(commentId: string): Promise<void> {
    await (await spaceRepo()).removeComment(id.value, commentId).catch(() => showToast(t('common.error'), 'error'))
  }
  return { id, space, post, draft, target, latest, send, remove }
}
export type Comments = ReturnType<typeof useComments>
