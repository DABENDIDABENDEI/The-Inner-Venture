<script setup lang="ts">
// 留言從底部滑上來，看完關掉還在原本的位置。
import { useI18n } from '@/core/i18n'
import { BottomSheet } from '@/ui'
import type { Comments } from '../composables/useComments'
import CommentBox from './CommentBox.vue'
import CommentThread from './CommentThread.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ comments: Comments }>()
const { t } = useI18n()
const { post } = props.comments
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.commentsN', { n: post?.comments.length ?? 0 })">
    <div class="in"><CommentThread :comments="comments" /></div>
    <template #actions><CommentBox :comments="comments" /></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .in { min-height: 34vh; padding-bottom: 6px; }
  @container phone (max-height: 520px) { .in { min-height: 0; } }
}
</style>
