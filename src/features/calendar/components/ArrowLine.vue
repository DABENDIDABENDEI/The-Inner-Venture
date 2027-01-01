<script setup lang="ts">
// 完成進度：一條往右走的箭頭，做完越多走得越遠，全部完成就走到底，在尾端放一次煙花。
import { computed, ref, watch } from 'vue'
import { burst } from '@/ui'

const props = defineProps<{ done: number; total: number; label: string }>()
const part = computed(() => (props.total ? props.done / props.total : 0))
const head = ref<SVGElement>()
let reached = false
watch(part, (now, before) => { reached = now === 1 && before < 1 })
function arrive(): void {
  if (reached && head.value) burst(head.value, { count: 18, reach: 74, size: 8 })
  reached = false
}
</script>

<template>
  <div class="way" role="img" :aria-label="label" data-part="progress" :data-full="part === 1 || undefined">
    <span class="gone" :style="{ width: `calc(28px + (100% - 28px) * ${part})` }" @transitionend.self="arrive">
      <svg ref="head" viewBox="0 0 12 18" aria-hidden="true"><path d="M2 2l8 7-8 7" /></svg>
    </span>
  </div>
</template>

<style scoped>
@layer features {
  .way { position: relative; height: 18px; display: flex; align-items: center; }
  .way::before { content: ''; position: absolute; left: 0; right: 0; height: 1.5px; border-radius: 1px; background: rgb(var(--ink-rgb) / 0.2); }
  .gone { position: relative; height: 2px; border-radius: 1px; background: var(--accent); transition: width 0.7s 0.25s cubic-bezier(0.3, 1.35, 0.5, 1); }
  svg { position: absolute; right: -1px; top: 50%; width: 12px; height: 18px; translate: 0 -50%; fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  /* 進場時從最左邊畫出來。 */
  @media (prefers-reduced-motion: no-preference) {
    .gone { animation: draw 0.8s 0.2s cubic-bezier(0.3, 0.9, 0.3, 1) backwards; }
    @keyframes draw { from { width: 14px; } }
  }
  @media (prefers-reduced-motion: reduce) { .gone { transition: none; } }
}
</style>
