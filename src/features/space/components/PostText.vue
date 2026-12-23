<script setup lang="ts">
// 動態的字。列表裡太長先收起來，點「展開」看完。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'

const props = defineProps<{ text: string; name?: string; clamp?: boolean }>()
const { t } = useI18n()
const open = ref(false)
const long = computed(() => props.clamp && (props.text.length > 130 || props.text.split('\n').length > 6))
</script>

<template>
  <div class="text"><p :class="{ cut: long && !open }"><b v-if="name">{{ name }}</b>{{ text }}</p><button v-if="long" type="button" :aria-expanded="open" @click="open = !open">{{ t(open ? 'space.fold' : 'space.unfold') }}</button></div>
</template>

<style scoped>
@layer features {
  .text { font-size: 15.5px; line-height: 1.72; }
  p { white-space: pre-wrap; overflow-wrap: anywhere; }
  .cut { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden; }
  b { margin-inline-end: 8px; font-weight: var(--weight-regular); color: var(--accent); }
  button { min-height: 32px; font-size: 13.5px; opacity: 0.75; }
  button:hover { opacity: 1; }
}
</style>
