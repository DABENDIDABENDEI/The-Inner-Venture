<script setup lang="ts">
// 一通電話裡說的話，一句一行。
defineProps<{ lines: { me?: boolean; who?: string; text: string }[]; nameOf: (who?: string) => string; label: string }>()
</script>

<template>
  <ol class="lines" :aria-label="label" tabindex="0">
    <li v-for="(line, i) in lines" :key="i" :data-me="line.me || undefined"><b v-if="!line.me">{{ nameOf(line.who) }}</b>{{ line.text }}</li>
  </ol>
</template>

<style scoped>
@layer features {
  .lines { margin: 0 0 10px; padding: 4px 0 8px; max-height: 44vh; overflow-y: auto; overscroll-behavior: contain; list-style: none; display: grid; gap: 10px; font-size: 14.5px; line-height: 1.65; }
  li { justify-self: start; max-width: 88%; padding: 8px 13px; border-radius: 4px 16px 16px; background: var(--ghost-bg); overflow-wrap: anywhere; }
  li[data-me] { justify-self: end; border-radius: 16px 4px 16px 16px; background: var(--accent-soft); }
  b { display: block; font-size: 12px; font-weight: 500; color: var(--text-soft); }
}
</style>
