<script setup lang="ts">
// 一則動態：頭像在左，其他都在右邊對齊同一條線，先看字、再看圖。一兩句話的可以寫在彩色底上。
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
  <article class="post" :data-author="post.author" :data-post="post.id">
    <Face :who="post.who" :by="post" :size="42" class="ava" />
    <PostHead :post="post" :now="now" class="top" @menu="emit('menu')" />
    <div class="main">
      <div v-if="look === 'paper'" class="pad" @click="tap()"><PaperBlock :paper="post.paper!" :text="post.text" /><HeartBurst :n="burst" /></div>
      <PostText v-else-if="post.text" :text="post.text" :clamp="preview" class="words" />
      <PostMedia v-if="look === 'media'" :post="post" class="media" @like="love" />
      <CardChip v-if="post.card" :card="post.card" class="chip" />
      <ActionRow :post="post" :faces="!preview" @like="emit('like')" @comment="emit('comment')" @share="emit('share')" />
      <CommentPeek v-if="preview" :post="post" :writing="writing" @open="emit('comment')" />
    </div>
  </article>
</template>

<style scoped>
@layer features {
  .post { display: grid; grid-template-columns: 42px minmax(0, 1fr); column-gap: 12px; padding: 18px 16px 12px; }
  .main { grid-column: 2; min-width: 0; }
  .words { margin-top: 6px; }
  .media, .pad { margin-top: 10px; }
  .pad { position: relative; border-radius: 16px; overflow: hidden; touch-action: manipulation; }
  .chip { margin: 10px 0 4px; }
}
</style>
