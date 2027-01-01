<script setup lang="ts">
// 夾在頁面裡的小紙條：摺起來的，點了才打開。
import { ref, watch } from 'vue'
import { penOf } from '@/core/paper'
import { useHand } from '@/ui'

const props = defineProps<{ text: string; writer: string; label: string; open?: boolean }>()
const emit = defineEmits<{ unfold: [] }>()
const shown = ref(!!props.open)
watch(() => props.open, (on) => { if (on) shown.value = true })
const ink = useHand(() => [[penOf(props.writer).hand, props.text]])
function toggle(): void {
  shown.value = !shown.value
  if (shown.value) emit('unfold')
}
</script>

<template>
  <button type="button" class="slip" data-part="tucked" :data-ink="ink" :data-open="shown || undefined" :aria-expanded="shown" :aria-label="shown ? undefined : label" :style="{ fontFamily: `var(--hand-${penOf(writer).hand})` }" @click="toggle">
    <span v-if="shown" class="words">{{ text }}</span>
    <span v-else class="fold" aria-hidden="true" />
  </button>
</template>

<style scoped>
@layer features {
  .slip { align-self: flex-start; width: 118px; min-height: 54px; margin: 30px 0 4px 4px; padding: 0; text-align: start; color: var(--ink-black); font-size: 17px; line-height: 1.6; background: var(--sheet-plain); border-radius: 2px; rotate: -3deg; box-shadow: 0 1px 1px rgb(var(--sheet-shade-rgb) / 0.22), 0 9px 16px -9px rgb(var(--sheet-shade-rgb) / 0.6); transition: width 0.4s cubic-bezier(.2, .8, .2, 1), rotate 0.4s; }
  .slip[data-open] { width: min(100%, 280px); padding: 14px 18px; rotate: 1deg; background: linear-gradient(transparent calc(50% - 1px), rgb(var(--sheet-shade-rgb) / 0.13) 50%, transparent calc(50% + 1px)), var(--sheet-plain); }
  .words { display: block; animation: unfold 0.45s ease-out; }
  .fold { display: block; height: 54px; background: linear-gradient(168deg, transparent 49.5%, rgb(var(--sheet-shade-rgb) / 0.2) 50%, rgb(var(--sheet-shade-rgb) / 0.05) 53%, transparent 70%); }
  @keyframes unfold { from { opacity: 0; clip-path: inset(0 0 100%); } }
  @media (prefers-reduced-motion: reduce) { .slip { transition: none; } .words { animation: none; } }
}
</style>
