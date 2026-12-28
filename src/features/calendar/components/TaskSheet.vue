<script setup lang="ts">
// 新增或編輯一件計劃：名稱、日期、時間、備註。
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, ModalDialog, TextField, useDraft } from '@/ui'
import type { Task, TaskDraft } from '../types'

const open = defineModel<boolean>('open', { required: true })
/** task：要編輯的那件，沒有就是新增；date：新增時預設的日期。 */
const props = defineProps<{ task?: Task; date: string }>()
const emit = defineEmits<{ save: [TaskDraft]; remove: [id: string] }>()
const { t } = useI18n()
const form = reactive({ name: '', date: '', time: '', note: '' })
const { dirty, mark } = useDraft(() => form)
const asking = ref(false)
watch(open, (on) => {
  if (!on) return
  const { name = '', date = props.date, time = '', note = '' } = props.task ?? {}
  Object.assign(form, { name, date, time, note })
  mark()
}, { immediate: true })
const ready = computed(() => !!form.name.trim() && !!form.date)

function save(): void {
  if (!ready.value) return
  emit('save', { id: props.task?.id, name: form.name.trim(), date: form.date, time: form.time || undefined, note: form.note.trim() || undefined })
  open.value = false
}
function remove(): void {
  if (props.task) emit('remove', props.task.id)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t(task ? 'calendar.task.edit' : 'calendar.day.add')" :dirty="dirty && ready" @save="save">
    <form class="form" data-part="task-sheet" @submit.prevent="save">
      <TextField v-model="form.name" :label="t('calendar.task.name')" :placeholder="t('calendar.task.namePlaceholder')" />
      <div class="two">
        <TextField v-model="form.date" type="date" :label="t('calendar.task.date')" />
        <TextField v-model="form.time" type="time" :label="t('calendar.task.time')" />
      </div>
      <TextField v-model="form.note" multiline :rows="2" :label="t('calendar.task.note')" />
    </form>
    <template #actions>
      <div class="actions">
        <GlassButton v-if="task" variant="ghost" @click="asking = true">{{ t('common.delete') }}</GlassButton>
        <GlassButton block :disabled="!ready || !dirty" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
  <ModalDialog v-model:open="asking" danger :title="t('calendar.task.removeTitle', { name: task?.name })" :confirm-text="t('common.delete')" @confirm="remove" />
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 14px; }
  .two { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 10px; }
  .actions { display: flex; gap: 10px; }
  .two :deep(input) { position: relative; min-width: 0; }
  /* 點欄位哪裡都能開選單；瀏覽器自己的小圖示是黑的，深色底上看不清楚。 */
  .two :deep(input::-webkit-calendar-picker-indicator) { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
}
</style>
