<script setup lang="ts">
// 一句留言：名字接著內容，下面是時間和「回覆」。
import { useI18n } from '@/core/i18n'
import { timeText } from '../logic/time'
import type { SpaceComment } from '../types'
import Face from './Face.vue'

defineProps<{ comment: SpaceComment; now: number; to?: string; on?: boolean; size?: number }>()
const emit = defineEmits<{ reply: []; remove: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="c" :data-author="comment.author" :data-comment="comment.id" :data-state="on ? 'on' : undefined">
    <Face :who="comment.who" :by="comment" :size="size ?? 36" />
    <div class="body">
      <p class="name">{{ comment.who.name }}</p>
      <p class="c-text"><span v-if="to" class="to">{{ t('space.mention', { name: to }) }}</span>{{ comment.text }}</p>
      <p class="under">
        <span>{{ timeText(comment, now) }}</span>
        <button v-if="comment.author === 'me'" type="button" @click="emit('remove')">{{ t('space.menu.remove') }}</button>
        <button v-else type="button" :aria-label="t('space.replyTo', { name: comment.who.name })" @click="emit('reply')">{{ t('space.reply') }}</button>
      </p>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .c { display: flex; gap: 12px; margin-inline: -8px; padding: 6px 8px 0; border-radius: 16px; }
  .c[data-state='on'] { background: rgb(var(--ink-rgb) / 0.08); }
  .body { flex: 1; min-width: 0; }
  .name { font-size: 13px; line-height: 1.4; opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .c[data-author='him'] .name { color: var(--accent); opacity: 1; }
  .c[data-author='passer'] .name { color: rgb(var(--mint-rgb)); opacity: 1; }
  .c-text { font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; }
  .to { margin-inline-end: 6px; color: rgb(var(--mint-rgb)); }
  .under { display: flex; align-items: center; gap: 8px; font-size: 12px; }
  .under span { opacity: 0.7; }
  .under button { min-width: 44px; min-height: 32px; padding: 0 8px; opacity: 0.85; }
  .under button:hover { opacity: 1; }
}
</style>
