<script setup lang="ts">
// 廣場的開頭：叫人來，還有幾則在路上，下面可以只看一種話題。
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon, showToast } from '@/ui'
import { busy, livenUp } from '../logic/life'

const topic = defineModel<string>('topic', { required: true })
defineProps<{ waiting: number; topics: string[] }>()
const emit = defineEmits<{ came: [] }>()
const { t } = useI18n()
async function go(): Promise<void> {
  try {
    await livenUp()
    emit('came')
    showToast(t('space.square.came'))
  } catch (err) {
    console.warn('[space] square failed', err)
    showToast(t('space.noPassers'), 'error')
  }
}
</script>

<template>
  <div class="bar">
    <span class="note" role="status">{{ busy.square ? t('space.square.busy') : waiting ? t('space.square.waiting', { n: waiting }) : t('space.square.quiet') }}</span>
    <GlassButton data-act="liven" :disabled="busy.square" @click="go"><Icon name="sparkle" :size="16" />{{ t('space.square.liven') }}</GlassButton>
  </div>
  <div v-if="topics.length > 1" class="topics" role="group" :aria-label="t('space.square.topics')">
    <button v-for="x in topics" :key="x" type="button" :aria-pressed="topic === x" @click="topic = topic === x ? '' : x">{{ t('space.topic', { name: x }) }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .bar { display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
  .note { flex: 1; min-width: 0; font-size: 14.5px; line-height: 1.5; }
  .topics { display: flex; gap: 6px; padding: 0 16px 10px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
  .topics::-webkit-scrollbar { display: none; }
  .topics button { flex: none; height: 36px; padding: 0 10px; border-radius: var(--radius-pill); font-size: 13.5px; color: rgb(var(--mint-rgb)); }
  .topics button:hover { background: rgb(var(--ink-rgb) / 0.08); }
  .topics button[aria-pressed='true'] { background: rgb(var(--mint-rgb) / 0.24); color: inherit; }
}
</style>
