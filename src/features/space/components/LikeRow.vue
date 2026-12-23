<script setup lang="ts">
// 喜歡：愛心、會慢慢變多的數字，和看得到名字的那幾位。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { SpacePost } from '../types'

const props = defineProps<{ post: SpacePost }>()
const emit = defineEmits<{ like: [] }>()
const { t } = useI18n()
const label = computed(() => `${t('space.like')} ${props.post.likes}`)
</script>

<template>
  <button type="button" class="like" :aria-pressed="post.liked" :data-state="post.liked ? 'on' : undefined" :aria-label="label" @click="emit('like')">
    <Icon name="heart" :size="18" /><span class="n">{{ post.likes }}</span>
  </button>
</template>

<style scoped>
@layer features {
  .like { min-width: 44px; min-height: 40px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 0 6px; font-size: 12.5px; opacity: 0.85; }
  .like:hover { opacity: 1; }
  .like[data-state='on'] { opacity: 1; color: var(--accent); }
  .like[data-state='on'] :deep(svg) { fill: var(--accent); animation: pop 0.32s ease-out; }
  .n { font-variant-numeric: tabular-nums; }
  @keyframes pop { 0% { transform: scale(0.6); } 60% { transform: scale(1.25); } 100% { transform: none; } }
  @media (prefers-reduced-motion: reduce) { .like[data-state='on'] :deep(svg) { animation: none; } }
}
</style>
