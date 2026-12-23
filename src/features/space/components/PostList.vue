<script setup lang="ts">
// 一整條動態，中間只用細線隔開。留言在這裡打開。
import { ref } from 'vue'
import { EmptyState } from '@/ui'
import { useComments } from '../composables/useComments'
import type { PostActions } from '../composables/usePostActions'
import type { Space } from '../composables/useSpace'
import type { SpacePost } from '../types'
import CommentSheet from './CommentSheet.vue'
import PostCard from './PostCard.vue'

const props = defineProps<{ posts: SpacePost[]; space: Space; actions: PostActions; empty: string }>()
const { now, writers } = props.space
const id = ref('')
const talking = ref(false)
const comments = useComments(id, props.space)
function talk(post: SpacePost): void {
  id.value = post.id
  talking.value = true
}
</script>

<template>
  <EmptyState v-if="!posts.length" :text="empty" />
  <TransitionGroup tag="div" name="rise" class="feed">
    <PostCard
      v-for="p in posts" :key="p.id" :post="p" :now="now" :writing="writers(p.id)" preview class="item"
      @like="actions.like(p)" @menu="actions.openMenu(p)" @share="actions.openShare(p)" @comment="talk(p)"
    />
  </TransitionGroup>
  <CommentSheet v-model:open="talking" :comments="comments" />
</template>

<style scoped>
@layer features {
  .item { border-top: 1px solid var(--hairline); }
  .rise-enter-active { transition: opacity 0.4s, transform 0.4s; }
  .rise-enter-from { opacity: 0; transform: translateY(-14px); }
  @media (prefers-reduced-motion: reduce) { .rise-enter-active { transition: none; } }
}
</style>
