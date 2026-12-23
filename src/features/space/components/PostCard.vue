<script setup lang="ts">
// 一則動態。只有文字時可以寫在便箋上；列表裡預覽最後兩則留言和正在寫的人。
import { computed } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon } from '@/ui'
import type { SpacePost } from '../types'
import CardChip from './CardChip.vue'
import LikeRow from './LikeRow.vue'
import PostHead from './PostHead.vue'
import PostMedia from './PostMedia.vue'
import WritingLine from './WritingLine.vue'

const props = withDefaults(defineProps<{ post: SpacePost; now: number; preview?: boolean; writing?: string[] }>(), { writing: () => [] })
const emit = defineEmits<{ like: []; menu: []; share: [] }>()
const { t } = useI18n()
const link = computed(() => featureRoute('space', 'post', { id: props.post.id }))
const media = computed(() => props.post.photos.length + (props.post.images?.length ?? 0) + (props.post.scenes?.length ?? 0) > 0)
const shown = computed(() => (props.preview ? props.post.comments.slice(-2) : []))
</script>

<template>
  <GlassCard as="article" radius="card" pad="14px 16px 12px" class="post" :data-author="post.author" :data-post="post.id">
    <PostHead :post="post" :now="now" @menu="emit('menu')" />
    <p v-if="post.text" class="text" :class="{ paper: post.paper && !media, long: post.text.length > 70 }" :data-paper="media ? undefined : post.paper">{{ post.text }}</p>
    <PostMedia :post="post" />
    <CardChip v-if="post.card" :card="post.card" />
    <footer class="acts">
      <LikeRow :post="post" @like="emit('like')" />
      <component :is="preview ? 'RouterLink' : 'span'" :to="preview ? link : undefined" class="act" :aria-label="t('space.commentsN', { n: post.comments.length })"><Icon name="chat" :size="18" /><span>{{ post.comments.length }}</span></component>
      <button type="button" class="act" :aria-label="t('space.menu.share')" @click="emit('share')"><Icon name="share" :size="17" /></button>
    </footer>
    <RouterLink v-if="shown.length || (preview && writing.length)" :to="link" class="peek">
      <span v-if="post.comments.length > 2" class="all">{{ t('space.allComments', { n: post.comments.length }) }}</span>
      <span v-for="c in shown" :key="c.id" class="peek-line" :data-author="c.author"><b>{{ c.who.name }}</b>{{ t('space.colon') }}{{ c.text }}</span>
      <WritingLine :names="writing" />
    </RouterLink>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .post { display: flex; flex-direction: column; gap: var(--space-3); }
  .text { font-size: 14.5px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
  .paper {
    --tint: var(--rose-rgb);
    position: relative; min-height: 148px; display: grid; place-items: center; padding: 34px 24px 26px; border-radius: 18px; overflow: hidden; text-align: center; font-size: 17px; letter-spacing: 0.5px;
    border: 1px solid rgb(var(--tint) / 0.4);
    background: radial-gradient(circle at 18% 0%, rgb(var(--tint) / 0.5), transparent 62%), radial-gradient(circle at 90% 110%, rgb(var(--tint) / 0.34), transparent 58%), rgb(var(--well-rgb) / 0.22);
  }
  .paper::before { content: '\201C'; position: absolute; left: 16px; top: 6px; font: 46px/1 var(--font-serif); opacity: 0.55; }
  .paper.long { text-align: start; font-size: 15px; }
  .paper[data-paper='lemon'] { --tint: var(--lemon-rgb); }
  .paper[data-paper='mint'] { --tint: var(--mint-rgb); }
  .paper[data-paper='lilac'] { --tint: var(--lilac-rgb); }
  .paper[data-paper='night'] { --tint: var(--well-rgb); }
  .acts { display: flex; align-items: center; gap: 6px; margin: -4px 0 -2px -6px; }
  .act { min-width: 44px; min-height: 40px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 0 6px; font-size: 12.5px; opacity: 0.85; color: inherit; text-decoration: none; }
  a.act:hover, button.act:hover { opacity: 1; }
  .peek { display: flex; flex-direction: column; gap: 5px; padding: 10px 12px; border-radius: 14px; background: var(--row-bg); color: inherit; text-decoration: none; }
  .all { font-size: 11.5px; opacity: 0.75; }
  .peek-line { font-size: 12.5px; line-height: 1.6; overflow-wrap: anywhere; }
  .peek-line b { font-weight: var(--weight-regular); color: var(--accent); }
  .peek-line[data-author='passer'] b { color: rgb(var(--mint-rgb)); }
  .peek-line[data-author='me'] b { color: inherit; opacity: 0.8; }
}
</style>
