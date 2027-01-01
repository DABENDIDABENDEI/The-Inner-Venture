<script setup lang="ts">
// 裝計劃的資料夾：未完成、已完成各一個，後面那個疊在前一個上。眼睛按鈕把裡面的收起來，會記住。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { FolderBox, Icon } from '@/ui'
import type { Show } from '../composables/useFlight'

const props = defineProps<{ id: 'todo' | 'done'; count: number; show: Show }>()
const { t } = useI18n()
const key = `calendar.folded.${props.id}`
const folded = ref(readSetting(key, false))
function flip(): void { void props.show(() => writeSetting(key, folded.value = !folded.value)) }
</script>

<template>
  <FolderBox :class="id" :title="t(`calendar.day.${id}`)" :data-folder="id">
    <template #tail>
      <button type="button" class="eye" :aria-pressed="folded" :aria-label="t(folded ? 'calendar.day.unfold' : 'calendar.day.fold', { name: t(`calendar.day.${id}`) })" @click="flip"><Icon :key="String(folded)" :name="folded ? 'eye-closed' : 'eye'" :size="24" /></button>
    </template>
    <div class="list" :data-list="id">
      <button v-if="folded && count" type="button" class="hidden" @click="flip">{{ t('calendar.day.folded', { n: count }) }}</button>
      <slot v-else />
    </div>
  </FolderBox>
</template>

<style scoped>
@layer features {
  .list { flex: 1; min-height: 84px; display: flex; flex-direction: column; padding: 10px 8px; }
  /* 半透明，後面的鐘看得到。 */
  .todo { --folder-bg: color-mix(in srgb, var(--panel-bg) 76%, transparent); }
  .todo .list { padding-bottom: 70px; }
  /* 疊上去：標題那一排蓋在前一個資料夾的下緣。 */
  .done { margin-top: -58px; --folder-bg: color-mix(in srgb, var(--stick-bg) 94%, transparent); --folder-ink: var(--text-soft); --shape-glow: drop-shadow(0 -2px 6px rgb(var(--shadow-rgb) / 0.08)); }
  .done .list { padding-bottom: 14px; }
  .eye { width: 48px; height: 44px; margin-inline-end: 6px; display: grid; place-items: center; color: inherit; }
  .done .eye { color: var(--text-soft); }
  .eye:active { scale: 0.88; }
  @media (prefers-reduced-motion: no-preference) {
    .eye :deep(svg) { animation: blink 0.3s ease-out; }
    .list > :deep(:not([data-task])) { animation: show 0.45s 0.1s ease-out backwards; }
    @keyframes blink { from { scale: 1 0.1; } }
    @keyframes show { from { opacity: 0; } }
  }
  .hidden { min-height: 54px; font-size: 13px; color: var(--text-soft); }
}
</style>
