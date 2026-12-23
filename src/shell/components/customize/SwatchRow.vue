<script setup lang="ts">
// 一排顏色圓點。
import { useI18n } from '@/core/i18n'
const model = defineModel<string>({ required: true })
defineProps<{ label: string; colors: readonly string[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="sw" role="group" :aria-label="label">
    <span class="lbl">{{ label }}</span>
    <div class="dots">
      <button
        v-for="c in colors" :key="c" type="button" class="dot" :style="{ background: c, '--c': c }" :aria-pressed="model === c"
        :aria-label="t(`shell.edit.colors.${c.slice(1)}`)" :data-state="model === c ? 'on' : 'off'" @click="model = c"
      />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .sw { display: flex; align-items: center; gap: 10px; }
  .lbl { width: 64px; flex: none; font-size: 11.5px; }
  .dots { display: flex; gap: 12px; }
  .dot { width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgb(var(--ink-rgb) / 0.45); box-shadow: 0 0 6px rgb(var(--halo-rgb) / 0.35); }
  .dot[data-state='on'] { box-shadow: 0 0 0 2px var(--glass-solid), 0 0 0 3.5px var(--text), 0 0 12px var(--c); }
}
</style>
