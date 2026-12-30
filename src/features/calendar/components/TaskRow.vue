<script setup lang="ts">
// 一件計劃：左邊打勾，點文字編輯。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Task } from '../types'

const props = defineProps<{ task: Task }>()
const emit = defineEmits<{ toggle: []; edit: [] }>()
const { t } = useI18n()
const more = computed(() => [
  props.task.repeat && t(`calendar.repeat.${props.task.repeat}`), props.task.focus && t('calendar.focus.note', { n: props.task.focus }),
  props.task.by && t('calendar.task.by', { name: props.task.by }), props.task.note,
].filter(Boolean).join(' · '))
</script>

<template>
  <div class="row" data-part="list-row" :data-state="task.done ? 'done' : 'todo'">
    <button
      type="button" role="checkbox" class="check" :aria-checked="task.done"
      :aria-label="t(task.done ? 'calendar.day.markTodo' : 'calendar.day.markDone', { name: task.name })" @click="emit('toggle')"
    >
      <Icon v-if="task.done" name="check" :size="14" :stroke-width="2.4" />
    </button>
    <button type="button" class="main" :aria-label="t('calendar.task.editNamed', { name: task.name })" @click="emit('edit')">
      <span class="text"><span class="name">{{ task.name }}</span><span v-if="more" class="more">{{ more }}</span></span>
      <Icon v-if="task.remind !== undefined && !task.done" name="bell" :size="14" />
      <span v-if="task.time" class="time">{{ task.time }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .row { min-height: 52px; padding: 6px var(--card-inset); border-radius: 18px; display: flex; align-items: center; gap: 12px; background: var(--row-bg); border: 1px solid var(--row-border); }
  .check { width: 26px; height: 26px; flex: none; border-radius: 50%; border: 1.5px solid rgb(var(--ink-rgb) / 0.8); display: flex; align-items: center; justify-content: center; }
  .row[data-state='done'] .check { background: var(--accent); border-color: var(--accent); color: var(--pill-text); box-shadow: 0 0 8px rgb(var(--rose-soft-rgb) / 0.7); }
  .main { flex: 1; min-width: 0; min-height: 40px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .name { font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
  .more { font-size: 11.5px; opacity: 0.75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row[data-state='done'] .name { opacity: 0.75; text-decoration: line-through; }
  .time { flex: none; font-size: 12px; opacity: 0.75; font-variant-numeric: tabular-nums; }
}
</style>
