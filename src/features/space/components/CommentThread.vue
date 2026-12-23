<script setup lang="ts">
// 全部留言，一串一串排。回覆太多先收起來。
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Comments } from '../composables/useComments'
import { threadsOf, type Thread } from '../logic/flow'
import CommentItem from './CommentItem.vue'
import WritingLine from './WritingLine.vue'

const props = defineProps<{ comments: Comments }>()
const { id, space, post, target, latest, remove } = props.comments
const { now } = space
const { t } = useI18n()
const FEW = 3
const root = ref<HTMLElement>()
const opened = ref(new Set<string>())
const threads = computed(() => threadsOf(post.value?.comments ?? []))
const shown = (x: Thread): Thread['replies'] => (opened.value.has(x.root.id) || x.replies.length <= FEW ? x.replies : x.replies.slice(0, FEW - 1))
const more = (x: Thread): number => x.replies.length - shown(x).length
watch(latest, async (mine) => {
  if (!mine) return
  const thread = threads.value.find((x) => x.replies.some((r) => r.comment.id === mine))
  if (thread) opened.value = new Set([...opened.value, thread.root.id])
  await nextTick()
  root.value?.querySelector(`[data-comment="${mine}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
})
</script>

<template>
  <div ref="root" class="comments">
    <p v-if="!threads.length" class="none">{{ t('space.firstComment') }}</p>
    <TransitionGroup tag="ul" name="pop" class="list">
      <li v-for="x in threads" :key="x.root.id">
        <CommentItem :comment="x.root" :now="now" :on="target?.id === x.root.id" @reply="target = x.root" @remove="remove(x.root.id)" />
        <div v-if="x.replies.length" class="replies">
          <CommentItem v-for="r in shown(x)" :key="r.comment.id" :comment="r.comment" :to="r.to" :now="now" :size="28" :on="target?.id === r.comment.id" @reply="target = r.comment" @remove="remove(r.comment.id)" />
          <button v-if="more(x)" type="button" class="more" @click="opened = new Set([...opened, x.root.id])">{{ t('space.moreReplies', { n: more(x) }) }}</button>
        </div>
      </li>
    </TransitionGroup>
    <WritingLine :names="space.writers(id)" class="writing" />
  </div>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: 6px; margin-inline: -8px; padding-inline: 8px; }
  .replies { position: relative; display: flex; flex-direction: column; margin-inline-start: 18px; padding-inline-start: 30px; }
  .replies::before { content: ''; position: absolute; left: 0; top: 2px; bottom: 16px; width: 1px; background: rgb(var(--line-rgb) / 0.4); }
  .more { align-self: flex-start; min-height: 36px; font-size: 13px; opacity: 0.8; }
  .none { padding: 26px 0; text-align: center; font-size: 13.5px; opacity: 0.8; }
  .writing { padding: 8px 0 4px 48px; }
  .pop-enter-active { transition: opacity 0.35s, transform 0.35s; }
  .pop-enter-from { opacity: 0; transform: translateY(8px); }
  @media (prefers-reduced-motion: reduce) { .pop-enter-active { transition: none; } }
}
</style>
