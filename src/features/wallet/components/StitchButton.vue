<script setup lang="ts">
// 縫了一圈線的按鈕。fill 是主要的那顆；顏色跟著外面的包裝。
import EdgeLine from './art/EdgeLine.vue'

defineProps<{ fill?: boolean; disabled?: boolean }>()
</script>

<template>
  <button type="button" class="stitch" :data-fill="fill || undefined" :disabled="disabled"><EdgeLine :gap="4" /><span><slot /></span></button>
</template>

<style scoped>
@layer features {
  .stitch { --r: min(var(--w-r), 16px); --seam: color-mix(in srgb, var(--tint-act) 55%, transparent); position: relative; min-width: 0; min-height: 50px; padding: 6px 14px; border: var(--w-rim) solid var(--w-line); border-radius: var(--r); background: var(--w-paper); color: var(--tint-act); font: 700 17px/1.2 var(--font-round); text-shadow: none; }
  .stitch[data-fill] { --seam: color-mix(in srgb, var(--w-act-ink) 80%, transparent); background: var(--tint-act); color: var(--w-act-ink); }
  span { position: relative; overflow-wrap: anywhere; }
  .stitch:active { translate: 0 2px; }
  .stitch:disabled { opacity: 0.5; }
}
</style>
