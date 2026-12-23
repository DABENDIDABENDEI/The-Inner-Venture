<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Task } from '../types'

defineProps<{ task: Task }>()
const emit = defineEmits<{ toggle: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="row" data-part="list-row" :data-state="task.done ? 'done' : 'todo'">
    <button
      type="button" role="checkbox" class="check" :aria-checked="task.done"
      :aria-label="t(task.done ? 'calendar.day.markTodo' : 'calendar.day.markDone', { name: task.name })" @click="emit('toggle')"
    >
      <Icon v-if="task.done" name="check" :size="14" :stroke-width="2.4" />
    </button>
    <span class="name">{{ task.name }}</span>
    <span class="dur">{{ task.duration }}</span>
    <span v-if="task.comments" class="comments" :aria-label="t('calendar.day.comments', { n: task.comments })">
      <Icon name="chat" :size="14" />{{ task.comments }}
    </span>
  </div>
</template>

<style scoped>
@layer features {
  .row { min-height: 52px; padding: 6px var(--card-inset); border-radius: 18px; display: flex; align-items: center; gap: 12px; background: var(--row-bg); border: 1px solid var(--row-border); }
  .check { width: 26px; height: 26px; flex: none; border-radius: 50%; border: 1.5px solid rgb(var(--ink-rgb) / 0.8); display: flex; align-items: center; justify-content: center; }
  .row[data-state='done'] .check { background: var(--accent); border-color: var(--accent); color: var(--pill-text); box-shadow: 0 0 8px rgb(var(--rose-soft-rgb) / 0.7); }
  .name { flex: 1; min-width: 0; font-size: 14px; }
  .row[data-state='done'] .name { opacity: 0.75; text-decoration: line-through; }
  .dur { font-size: 12px; opacity: 0.75; }
  .comments { display: flex; align-items: center; gap: 3px; font-size: 11.5px; opacity: 0.85; }
}
</style>
