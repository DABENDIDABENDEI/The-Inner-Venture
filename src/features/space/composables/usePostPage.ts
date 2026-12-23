// 一則動態的頁面：留言、回覆誰，留完等對方回。
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { setMe, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { answer, spaceRepo } from '../logic/life'
import type { SpaceComment } from '../types'
import { useSpace } from './useSpace'

export function usePostPage() {
  const { t } = useI18n()
  const route = useRoute()
  const id = computed(() => String(route.query.id ?? ''))
  const space = useSpace()
  const post = computed(() => space.posts.value.find((p) => p.id === id.value))
  const draft = ref('')
  const target = shallowRef<SpaceComment>()
  const end = useTemplateRef<HTMLElement>('end')

  async function send(): Promise<void> {
    const text = draft.value.trim()
    if (!text || !post.value) return
    const [postId, replyTo] = [id.value, target.value?.id]
    draft.value = ''
    target.value = undefined
    try {
      const [commentId] = await (await spaceRepo()).comment(postId, [{ author: 'me', personaId: space.home.value?.id || undefined, text, replyTo }])
      await space.refresh()
      void nextTick(() => end.value?.scrollIntoView({ block: 'end', behavior: 'smooth' }))
      await answer(postId, commentId)
    } catch (err) {
      console.warn('[space] reply failed', err)
      showToast(t('space.noReply'), 'error')
    }
  }
  async function removeComment(commentId: string): Promise<void> {
    await (await spaceRepo()).removeComment(id.value, commentId).catch(() => showToast(t('common.error'), 'error'))
  }
  async function become(next: Me): Promise<void> {
    await setMe(next.id)
    await space.refresh()
  }
  return { id, space, post, draft, target, send, removeComment, become }
}
