<script setup lang="ts">
// 抽屜裡的一列動作：圖示＋文字。
import { Icon, type IconName } from '@/ui'
defineProps<{ icon: IconName; label: string; note?: string; danger?: boolean }>()
</script>

<template>
  <button type="button" class="act" :class="{ danger }"><Icon :name="icon" :size="20" /><span class="txt"><span>{{ label }}</span><small v-if="note">{{ note }}</small></span><slot /></button>
</template>

<style scoped>
@layer features {
  .act { width: 100%; min-height: 52px; display: flex; align-items: center; gap: 14px; padding: 6px 4px; border-bottom: 1px solid var(--hairline); font-size: 14.5px; text-align: start; color: inherit; }
  .act:last-child { border-bottom: 0; }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  small { font-size: 12px; opacity: 0.8; }
  .danger { color: var(--danger); }
  @media (hover: hover) { .act:hover { color: var(--accent); } }
}
</style>
