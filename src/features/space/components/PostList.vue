<script setup lang="ts">
// 一串動態。新到的會輕輕滑進來。
import { EmptyState } from '@/ui'
import type { PostActions } from '../composables/usePostActions'
import type { Space } from '../composables/useSpace'
import type { SpacePost } from '../types'
import PostCard from './PostCard.vue'

defineProps<{ posts: SpacePost[]; space: Space; actions: PostActions; empty: string }>()
</script>

<template>
  <EmptyState v-if="!posts.length" :text="empty" />
  <TransitionGroup tag="div" name="rise" class="feed">
    <PostCard
      v-for="p in posts" :key="p.id" :post="p" :now="space.now.value" :writing="space.writers(p.id)" preview
      @like="actions.like(p)" @menu="actions.openMenu(p)" @share="actions.openShare(p)"
    />
  </TransitionGroup>
</template>

<style scoped>
@layer features {
  .feed { display: flex; flex-direction: column; gap: 14px; }
  .rise-enter-active { transition: opacity 0.4s, transform 0.4s; }
  .rise-enter-from { opacity: 0; transform: translateY(-14px); }
  @media (prefers-reduced-motion: reduce) { .rise-enter-active { transition: none; } }
}
</style>
