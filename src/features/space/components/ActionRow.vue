<script setup lang="ts">
// 喜歡、留言、拿去聊。faces：右邊放最近喜歡的幾個人（只有單獨看一則時，列表裡太亂）。
import { computed } from 'vue'
import { isUsable } from '@/core/feature'
import { useI18n, joined } from '@/core/i18n'
import { Icon } from '@/ui'
import type { SpacePost } from '../types'
import Face from './Face.vue'

const props = defineProps<{ post: SpacePost; faces?: boolean }>()
const emit = defineEmits<{ like: []; comment: []; share: [] }>()
const { t } = useI18n()
const likers = computed(() => (props.faces ? props.post.likers?.slice(0, 3) ?? [] : []))
</script>

<template>
  <div class="acts">
    <button type="button" class="act like" :aria-pressed="post.liked" :data-state="post.liked ? 'on' : undefined" :aria-label="t('space.likeN', { n: post.likes })" @click="emit('like')"><Icon name="heart" :size="22" /><span class="n">{{ post.likes }}</span></button>
    <button type="button" class="act" data-act="comment" :aria-label="t('space.commentsN', { n: post.comments.length })" @click="emit('comment')"><Icon name="chat" :size="22" /><span class="n">{{ post.comments.length }}</span></button>
    <button v-if="isUsable('chat')" type="button" class="act" :aria-label="t('space.menu.share')" @click="emit('share')"><Icon name="send" :size="21" /></button>
    <span v-if="likers.length" class="faces" role="img" :aria-label="t('space.likedBy', { name: joined(likers.map((l) => l.who.name)) })"><Face v-for="(l, i) in likers" :key="i" :who="l.who" :by="l" :size="22" still /></span>
  </div>
</template>

<style scoped>
@layer features {
  .acts { display: flex; align-items: center; gap: 4px; margin-inline-start: -10px; }
  .act { min-width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 0 10px; font-size: 13.5px; color: var(--text-soft); }
  .act:hover { color: var(--text); }
  .n { font-variant-numeric: tabular-nums; }
  .like[data-state='on'] { color: var(--accent); }
  .like[data-state='on'] :deep(svg) { fill: currentColor; animation: pop 0.32s ease-out; }
  .faces { display: flex; margin-inline-start: auto; }
  .faces > * + * { margin-inline-start: -7px; }
  @keyframes pop { 0% { transform: scale(0.6); } 60% { transform: scale(1.25); } 100% { transform: none; } }
  @media (prefers-reduced-motion: reduce) { .like[data-state='on'] :deep(svg) { animation: none; } }
}
</style>
