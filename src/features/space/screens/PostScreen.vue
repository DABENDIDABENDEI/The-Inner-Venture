<script setup lang="ts">
// 單獨一則動態和全部留言（從動靜、格子牆、聊天點進來）。
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, EmptyState, useBack } from '@/ui'
import CommentBox from '../components/CommentBox.vue'
import CommentThread from '../components/CommentThread.vue'
import PostCard from '../components/PostCard.vue'
import LongSheet from '../components/LongSheet.vue'
import PostMenu from '../components/PostMenu.vue'
import { useComments } from '../composables/useComments'
import { usePostActions } from '../composables/usePostActions'
import { useSpace } from '../composables/useSpace'

const { t } = useI18n()
const route = useRoute()
const id = computed(() => String(route.query.id ?? ''))
const space = useSpace()
const { now, loading, error, reload } = space
const comments = useComments(id, space)
const { post } = comments
const actions = usePostActions()
const back = useBack(() => '/app/space/home')
/** 在這裡刪掉或拉黑以後，這一則就不在了：退回上一頁，也跳過被拉黑那位的主頁。 */
watch(post, (now, was) => {
  if (!was || now) return
  const known = !was.passerId || space.passers.value.some((p) => p.id === was.passerId)
  void back(was.id, ...(known ? [] : [was.passerId!]))
})
const write = (): void => { document.querySelector<HTMLElement>('[data-screen=space-post] form[data-part=input] textarea')?.focus() }
</script>

<template>
  <AppScreen screen="space-post" feature="space" :title="t('space.postTitle')" bleed>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!post" :text="t('space.missing')" />
      <LongSheet v-else class="sheet">
        <PostCard :post="post" :now="now" @like="actions.like(post)" @menu="actions.openMenu(post)" @share="actions.openShare(post)" @comment="write" />
        <div class="talk"><CommentThread :comments="comments" /></div>
      </LongSheet>
    </AsyncBlock>
    <template v-if="post" #bottom><CommentBox :comments="comments" /></template>
    <PostMenu :actions="actions" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .sheet { min-height: 100%; padding-bottom: 20px; }
  .talk { padding: 12px 16px; border-top: 1px solid var(--hairline); }
}
</style>
