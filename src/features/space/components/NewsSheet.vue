<script setup lang="ts">
// 動靜：誰在你的動態留言、誰回了你。點一則去看。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { BottomSheet, EmptyState } from '@/ui'
import type { News } from '../logic/news'
import { timeText } from '../logic/time'
import Face from './Face.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ news: News[]; fresh: Set<string>; now: number }>()
const { t } = useI18n()
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.news.title')">
    <EmptyState v-if="!news.length" :text="t('space.news.empty')" />
    <div class="list">
      <RouterLink v-for="n in news" :key="n.comment.id" :to="featureRoute('space', 'post', { id: n.post.id })" class="row" :data-state="fresh.has(n.comment.id) ? 'new' : undefined">
        <Face :who="n.comment.who" :by="n.comment" :size="40" still />
        <span class="main"><span class="line">{{ t(`space.news.${n.kind}`, { name: n.comment.who.name }) }}</span><span class="text">{{ n.comment.text }}</span></span>
        <span class="time">{{ timeText(n.comment, now) }}</span>
      </RouterLink>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: 6px; padding-bottom: 8px; }
  .row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--row-border); border-radius: 18px; background: var(--row-bg); color: inherit; text-decoration: none; }
  .row[data-state='new'] { border-color: var(--accent); box-shadow: inset 3px 0 var(--badge-bg); }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .line { font-size: 12.5px; opacity: 0.85; }
  .text { font-size: 14px; }
  .line, .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .time { flex: none; font-size: 11.5px; opacity: 0.8; }
}
</style>
