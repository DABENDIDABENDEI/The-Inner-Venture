<script setup lang="ts">
// 一則動態，照內容換樣子：有圖的圖滿版、字在下面；一兩句的用彩色底大字；其他就是頭像在左、字在右，像讀訊息一樣。
import { computed } from 'vue'
import { useTaps } from '../composables/useTaps'
import { mediaOf } from '../logic/look'
import type { SpacePost } from '../types'
import ActionRow from './ActionRow.vue'
import CardChip from './CardChip.vue'
import CommentPeek from './CommentPeek.vue'
import Face from './Face.vue'
import HeartBurst from './HeartBurst.vue'
import PaperBlock from './PaperBlock.vue'
import PostHead from './PostHead.vue'
import PostMedia from './PostMedia.vue'
import PostText from './PostText.vue'

const props = withDefaults(defineProps<{ post: SpacePost; now: number; preview?: boolean; writing?: string[] }>(), { writing: () => [] })
const emit = defineEmits<{ like: []; menu: []; share: []; comment: [] }>()
const look = computed(() => (mediaOf(props.post).length ? 'media' : props.post.paper && props.post.text ? 'paper' : 'text'))
/** 點兩下只會變成喜歡，不會取消。 */
const love = (): void => { if (!props.post.liked) emit('like') }
const { burst, tap } = useTaps(love)
</script>

<template>
  <article class="post" :data-author="post.author" :data-post="post.id" :data-look="look">
    <Face :who="post.who" :by="post" :size="42" class="ava" />
    <PostHead :post="post" :now="now" class="top" @menu="emit('menu')" />
    <PostMedia v-if="look === 'media'" :post="post" class="wide" @like="love" />
    <div v-else-if="look === 'paper'" class="wide pad" @click="tap()"><PaperBlock :paper="post.paper!" :text="post.text" /><HeartBurst :n="burst" /></div>
    <PostText v-else-if="post.text" :text="post.text" :clamp="preview" class="main words" />
    <div class="main">
      <CardChip v-if="post.card && look === 'text'" :card="post.card" class="chip" />
      <ActionRow :post="post" @like="emit('like')" @comment="emit('comment')" @share="emit('share')" />
      <PostText v-if="look === 'media' && post.text" :text="post.text" :name="post.who.name" :clamp="preview" />
      <CardChip v-if="post.card && look !== 'text'" :card="post.card" class="chip" />
      <CommentPeek v-if="preview" :post="post" :writing="writing" @open="emit('comment')" />
    </div>
  </article>
</template>

<style scoped>
@layer features {
  .post { --side: 16px; display: grid; grid-template-columns: 42px minmax(0, 1fr); column-gap: 12px; padding: 14px 0 10px; }
  .ava { grid-column: 1; margin-inline-start: var(--side); }
  .post { grid-template-columns: calc(42px + var(--side)) minmax(0, 1fr); }
  .top, .post[data-look='text'] .main { margin-inline-end: var(--side); }
  .main { grid-column: 2; min-width: 0; }
  .words { margin-top: 4px; }
  .wide { grid-column: 1 / -1; min-width: 0; margin-top: 12px; }
  .pad { position: relative; margin-inline: var(--side); border-radius: 20px; overflow: hidden; touch-action: manipulation; }
  .post:not([data-look='text']) .main { grid-column: 1 / -1; margin-inline: var(--side); }
  .chip { margin: 10px 0 4px; }
}
</style>
