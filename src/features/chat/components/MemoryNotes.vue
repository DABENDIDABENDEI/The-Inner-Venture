<script setup lang="ts">
// 他記得的事：一件一張便條，橫著排。點任何一張都打開同一個編輯抽屜。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const props = defineProps<{ text: string }>()
defineEmits<{ edit: [] }>()
const { t } = useI18n()
const notes = computed(() => props.text.split('\n').map((l) => l.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean))
</script>

<template>
  <div class="notes" data-set="memory">
    <button v-for="(n, i) in notes" :key="i" type="button" class="note" @click="$emit('edit')"><span>{{ n }}</span></button>
    <button type="button" class="note add" :class="{ wide: !notes.length }" @click="$emit('edit')"><Icon name="plus" :size="18" />{{ t(notes.length ? 'chat.memory.add' : 'chat.memory.empty') }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .notes { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; padding: 6px 4px 8px; }
  .note {
    --paper: var(--paper-lemon-rgb); flex: none; width: 128px; height: 92px; padding: 11px 12px; border-radius: 4px 14px 14px 14px; text-align: start; font-size: 13px; line-height: 1.5;
    background: rgb(var(--paper) / 0.92); color: rgb(var(--paper-ink-rgb)); text-shadow: none; box-shadow: 0 3px 8px rgb(var(--shadow-rgb) / 0.16); transform: rotate(-1.2deg);
  }
  .note:nth-child(3n + 2) { --paper: var(--paper-rose-rgb); transform: rotate(1deg); }
  .note:nth-child(3n) { --paper: var(--paper-mint-rgb); transform: rotate(-0.4deg); }
  .note span { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow-wrap: anywhere; }
  .add {
    width: 92px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    border: 1.5px dashed var(--ghost-border); background: var(--ghost-bg); color: inherit; box-shadow: none; font-size: 12.5px;
  }
  .note.add { transform: none; }
  .wide { width: 100%; height: 72px; }
}
</style>
