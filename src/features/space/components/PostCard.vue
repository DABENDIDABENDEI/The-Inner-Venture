<script setup lang="ts">
// 一則動態：誰、什麼時候、文字、照片、按讚和留言數；列表裡會預覽兩則留言。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AvatarBlob, GlassCard, Icon } from '@/ui'
import SpacePhoto from './SpacePhoto.vue'
import type { SpacePerson, SpacePost } from '../types'

const props = defineProps<{ post: SpacePost; people: Record<'him' | 'me', SpacePerson>; preview?: boolean }>()
const emit = defineEmits<{ like: [id: string] }>()
const { t } = useI18n()
const who = computed(() => props.people[props.post.author])
const shown = computed(() => (props.preview ? props.post.comments.slice(-2) : []))
</script>

<template>
  <GlassCard as="article" radius="card" pad="16px" class="post" :data-author="post.author">
    <header class="head">
      <AvatarBlob :seed="who.seed" :size="40" shape="round" />
      <span class="meta"><span class="name">{{ who.name }}</span><span class="time">{{ post.time }}</span></span>
    </header>
    <p class="text">{{ post.text }}</p>
    <div v-if="post.photos.length" class="photos" :data-count="post.photos.length">
      <SpacePhoto v-for="(tone, i) in post.photos" :key="i" :tone="tone" />
    </div>
    <footer class="acts">
      <button type="button" class="act" :aria-pressed="post.liked" :data-state="post.liked ? 'on' : undefined" :aria-label="t('space.like')" @click="emit('like', post.id)">
        <Icon name="heart" :size="17" /><span>{{ post.likes }}</span>
      </button>
      <RouterLink :to="featureRoute('space', 'post', { id: post.id })" class="act" :aria-label="t('space.comments')">
        <Icon name="chat" :size="17" /><span>{{ post.comments.length }}</span>
      </RouterLink>
    </footer>
    <RouterLink v-if="shown.length" :to="featureRoute('space', 'post', { id: post.id })" class="peek">
      <span v-for="c in shown" :key="c.id" class="peek-line"><b>{{ people[c.author].name }}</b>{{ t('space.colon') }}{{ c.text }}</span>
    </RouterLink>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .post { display: flex; flex-direction: column; gap: var(--space-3); }
  .head { display: flex; align-items: center; gap: 10px; }
  .meta { display: flex; flex-direction: column; gap: 3px; }
  .name { font-size: 14px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .time { font-size: 12px; opacity: 0.9; }
  .text { font-size: 14px; line-height: 1.75; white-space: pre-wrap; }
  .photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .photos[data-count='1'] { grid-template-columns: 1fr 1fr; }
  .photos[data-count='2'] { grid-template-columns: 1fr 1fr; }
  .acts { display: flex; gap: 18px; padding-top: 2px; }
  .act { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; opacity: 0.8; color: inherit; text-decoration: none; min-height: 32px; }
  .act[data-state='on'] { opacity: 1; color: var(--accent); }
  .act[data-state='on'] :deep(svg) { fill: var(--accent); }
  .peek { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 12px; background: var(--row-bg); color: inherit; text-decoration: none; }
  .peek-line { font-size: 12px; line-height: 1.6; opacity: 0.9; }
  .peek-line b { font-weight: var(--weight-regular); color: var(--accent); }
  @container phone (min-width: 1000px) { .photos { max-width: 520px; } }
}
</style>
