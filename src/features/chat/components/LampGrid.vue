<script setup lang="ts">
// App 關聯的開關，一格一盞燈：亮著＝開。全部攤在眼前，點一下就切換。
import { aside } from '@/core/i18n'
import type { ChatLink } from '@/core/links'
import { Icon, type IconName } from '@/ui'

defineProps<{ items: ChatLink[]; label: string }>()
defineEmits<{ toggle: [key: string, on: boolean] }>()
</script>

<template>
  <div class="lamps" role="group" :aria-label="label">
    <button
      v-for="l in items" :key="l.key" type="button" role="switch" class="lamp" :data-link="l.key" :data-state="l.on ? 'on' : 'off'"
      :aria-checked="l.on" :aria-label="l.label + aside(l.app)" :title="l.label" @click="$emit('toggle', l.key, !l.on)"
    >
      <Icon :name="l.icon as IconName" :size="22" /><span>{{ l.short }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .lamps { display: grid; grid-template-columns: repeat(auto-fill, minmax(66px, 1fr)); gap: 8px; }
  .lamp {
    position: relative; min-height: 66px; padding: 9px 2px 7px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    border: 1px dashed var(--ghost-border); border-radius: 20px; font-size: 12px; line-height: 1.3; text-align: center;
  }
  .lamp > * { opacity: 0.85; }
  /* 右上角的小燈：不只靠底色分辨開關。 */
  .lamp::after { content: ''; position: absolute; top: 8px; right: 9px; width: 7px; height: 7px; border: 1px solid currentColor; border-radius: 50%; opacity: 0.6; }
  .lamp[data-state='on'] { border-style: solid; background: var(--glass-bg); box-shadow: inset 0 0 0 40px var(--accent-soft); }
  .lamp[data-state='on'] > * { opacity: 1; }
  .lamp[data-state='on']::after { border-color: transparent; background: var(--accent); box-shadow: var(--accent-glow); opacity: 1; }
  .lamp:active { transform: scale(0.95); }
}
</style>
