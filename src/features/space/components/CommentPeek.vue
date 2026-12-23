<script setup lang="ts">
// 動態下面先看兩句留言，點了打開全部。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { SpacePost } from '../types'
import WritingLine from './WritingLine.vue'

const props = defineProps<{ post: SpacePost; writing: string[] }>()
const emit = defineEmits<{ open: [] }>()
const { t } = useI18n()
const shown = computed(() => props.post.comments.slice(-2))
</script>

<template>
  <button v-if="shown.length || writing.length" type="button" class="peek" @click="emit('open')">
    <span v-if="post.comments.length > 2" class="all">{{ t('space.allComments', { n: post.comments.length }) }}</span>
    <span v-for="c in shown" :key="c.id" class="line" :data-author="c.author"><b>{{ c.who.name }}</b>{{ c.text }}</span>
    <WritingLine :names="writing" />
  </button>
</template>

<style scoped>
@layer features {
  .peek { width: 100%; display: flex; flex-direction: column; gap: 3px; padding: 2px 0 8px; text-align: start; }
  .all { font-size: 13.5px; line-height: 1.7; opacity: 0.72; }
  .line { font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  b { margin-inline-end: 7px; font-weight: var(--weight-regular); color: var(--accent); }
  .line[data-author='passer'] b { color: rgb(var(--mint-rgb)); }
  .line[data-author='me'] b { color: inherit; opacity: 0.8; }
}
</style>
