<script setup lang="ts">
// 答案的格子：有幾個字、已經給你看了哪幾個。
import { useI18n } from '@/core/i18n'

defineProps<{ slots: string[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="slots" data-part="word-slots" role="img" :aria-label="`${t('games.round.slots', { n: slots.length })} ${slots.filter(Boolean).join('')}`">
    <span v-for="(s, i) in slots" :key="i" class="slot" :data-state="s ? 'hit' : 'empty'">{{ s }}</span>
  </div>
</template>

<style scoped>
@layer features {
  .slots { display: flex; justify-content: center; gap: 8px; }
  .slot { width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 21px; border: 1px solid var(--field-border, var(--glass-border)); background: var(--ghost-bg); }
  .slot[data-state='hit'] { background: var(--accent-soft); }
}
</style>
