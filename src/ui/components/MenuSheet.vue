<script setup lang="ts">
// 「⋮」打開的選單：一行一件事。選了先關上再送出。
import type { IconName } from '../icons/paths'
import BottomSheet from './BottomSheet.vue'
import Icon from './Icon.vue'

export interface MenuItem { id: string; label: string; icon: IconName; note?: string; danger?: boolean; off?: boolean }
const open = defineModel<boolean>('open', { required: true })
defineProps<{ title: string; items: MenuItem[] }>()
const emit = defineEmits<{ pick: [id: string] }>()
function pick(id: string): void {
  open.value = false
  emit('pick', id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <div class="menu">
      <button v-for="x in items" :key="x.id" type="button" class="item" :class="{ danger: x.danger }" :data-menu="x.id" :disabled="x.off" @click="pick(x.id)">
        <Icon :name="x.icon" :size="19" /><span class="what">{{ x.label }}</span><span v-if="x.note" class="note">{{ x.note }}</span>
      </button>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .menu { display: flex; flex-direction: column; padding-bottom: 8px; }
  .item { min-height: 52px; display: flex; align-items: center; gap: 14px; text-align: start; font-size: 15px; color: inherit; }
  .item + .item { border-top: 1px solid var(--hairline); }
  .item:disabled { opacity: 0.45; }
  .item :deep(svg) { flex: none; }
  .what { flex: 1; min-width: 0; }
  .note { max-width: 50%; font-size: 13px; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .danger { color: var(--danger); }
  @media (hover: hover) { .item:enabled:hover { color: var(--accent); } }
}
</style>
