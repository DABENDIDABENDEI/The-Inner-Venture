<script setup lang="ts">
// 答案的格子：有幾個字、已經給你看了哪幾個。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'

const props = defineProps<{ slots: string[] }>()
const { t } = useI18n()
/** 一排放幾格：字母多的英文詞分成兩排。 */
const row = computed(() => (props.slots.length > 10 ? Math.ceil(props.slots.length / 2) : Math.max(1, props.slots.length)))
</script>

<template>
  <div class="slots" :style="{ '--row': row }" data-part="word-slots" role="img" :aria-label="`${t('games.round.slots', { n: slots.length })} ${slots.filter(Boolean).join('')}`">
    <span v-for="(s, i) in slots" :key="i" class="slot" :data-state="s ? 'hit' : 'empty'">{{ s }}</span>
  </div>
</template>

<style scoped>
@layer features {
  .slots { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px min(8px, calc(40px / var(--row))); }
  .slot { width: min(44px, calc((100% - 48px) / var(--row))); aspect-ratio: 1; border-radius: 30%; display: flex; align-items: center; justify-content: center; font-size: min(21px, calc(170px / var(--row))); border: 1px solid var(--field-border, var(--glass-border)); background: var(--ghost-bg); }
  .slot[data-state='hit'] { background: var(--accent-soft); }
}
</style>
