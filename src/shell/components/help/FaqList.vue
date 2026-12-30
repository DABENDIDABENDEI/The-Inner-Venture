<script setup lang="ts">
// 常見問題：點問題展開答案。
import { Icon } from '@/ui'
import type { Faq } from '../../help/topics'

defineProps<{ items: Faq[] }>()
</script>

<template>
  <div class="faq" data-part="faq">
    <details v-for="f in items" :key="`${f.topic}/${f.id}`" :data-faq="`${f.topic}/${f.id}`">
      <summary><span>{{ f.q }}</span><Icon name="down" :size="16" /></summary>
      <p>{{ f.a }}</p>
    </details>
  </div>
</template>

<style scoped>
@layer components {
  details + details { border-top: 1px solid var(--hairline); }
  summary { min-height: 50px; padding: 10px var(--row-pad); display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14.5px; line-height: 1.45; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary svg { flex: none; color: var(--settings-muted); }
  details[open] summary svg { rotate: 180deg; }
  p { padding: 0 var(--row-pad) 14px; font-size: 13.5px; line-height: 1.7; white-space: pre-line; color: var(--settings-muted); overflow-wrap: anywhere; }
  @media (hover: hover) { summary:hover { background: var(--ghost-bg); } }
}
</style>
