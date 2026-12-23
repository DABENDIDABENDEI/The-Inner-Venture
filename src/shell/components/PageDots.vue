<script setup lang="ts">
import { useI18n } from '@/core/i18n'

defineProps<{ count: number; active: number }>()
defineEmits<{ pick: [page: number] }>()
const { t } = useI18n()
</script>

<template>
  <div data-part="page-dots" class="dots" data-gesture-lock>
    <button
      v-for="i in count" :key="i" type="button" class="dot" :data-state="i - 1 === active ? 'on' : 'off'"
      :aria-label="t('shell.home.page', { n: i })" :aria-current="i - 1 === active ? 'page' : undefined"
      @click="$emit('pick', i - 1)"
    />
  </div>
</template>

<style scoped>
@layer components {
  .dots { display: flex; justify-content: safe center; align-self: center; max-width: 100%; }
  .dot { position: relative; width: 24px; height: 6px; display: grid; place-items: center; }
  .dot::before { content: ''; position: absolute; inset: -9px 0; }
  .dot::after { content: ''; width: 6px; height: 6px; border-radius: 3px; background: var(--track); }
  .dot[data-state='on']::after { width: 18px; background: var(--text); box-shadow: var(--dot-glow, 0 0 8px var(--text)); }
  @media (hover: hover) {
    .dot:hover::after { background: var(--text); }
  }
}
</style>
