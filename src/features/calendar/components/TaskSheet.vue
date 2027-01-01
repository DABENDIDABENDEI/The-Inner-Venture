<script setup lang="ts">
// 新增或編輯一件計劃：名稱、日期、幾點到幾點（都可以不填）、重複、提醒、備註。
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, ModalDialog, TextField, useDraft } from '@/ui'
import { lengthOf, nextDay, shifted } from '../logic/hours'
import { LEADS } from '../logic/remind'
import { REPEATS, type Repeat } from '../logic/repeat'
import type { Task, TaskDraft } from '../types'
import ChipPick from './ChipPick.vue'

const open = defineModel<boolean>('open', { required: true })
/** task：要編輯的那件，沒有就是新增；date：新增時預設的日期。 */
const props = defineProps<{ task?: Task; date: string }>()
const emit = defineEmits<{ save: [TaskDraft]; remove: [id: string, date?: string] }>()
const { t } = useI18n()
const NONE = 'none'
const form = reactive({ name: '', date: '', time: '', end: '', note: '', repeat: NONE as Repeat | typeof NONE, remind: -1 })
const { dirty, mark } = useDraft(() => form)
const asking = ref(false)
watch(open, (on) => {
  if (!on) return
  const { name = '', date = props.date, since = date, time = '', end = '', note = '', repeat = NONE, remind = -1 } = props.task ?? {}
  Object.assign(form, { name, date: since, time, end, note, repeat, remind })
  mark()
}, { immediate: true })
/** 改開始時間時，結束時間跟著移，一樣長。 */
const start = computed({
  get: () => form.time,
  set: (time: string) => {
    form.end = form.end && form.end !== form.time ? shifted({ time: form.time, end: form.end }, time) ?? '' : ''
    form.time = time
  },
})
const long = computed(() => {
  const n = form.end === form.time ? 0 : lengthOf(form)
  const [h, m] = [Math.floor(n / 60), n % 60]
  const text = [h && t('calendar.task.hours', { n: h }), m && t('calendar.task.minutes', { n: m })].filter(Boolean).join(' ')
  return text && (nextDay(form) ? t('calendar.task.toNext', { text }) : t('calendar.task.total', { text }))
})
const ready = computed(() => !!form.name.trim() && !!form.date)
const repeats = computed(() => [NONE, ...REPEATS].map((v) => ({ v, label: t(`calendar.repeat.${v}`) })) as { v: typeof form.repeat; label: string }[])
const leads = computed(() => [-1, ...LEADS].map((v) => ({ v, label: t(`calendar.lead.${v < 0 ? NONE : v}`) })))

function save(): void {
  if (!ready.value) return
  emit('save', {
    id: props.task?.id, name: form.name.trim(), date: form.date, time: form.time || undefined, end: form.time && form.end !== form.time ? form.end || undefined : undefined, note: form.note.trim() || undefined,
    repeat: form.repeat === NONE ? undefined : form.repeat, remind: form.remind < 0 ? undefined : form.remind,
  })
  open.value = false
}
/** date：重複的計劃只刪掉那一天。 */
function remove(date?: string): void {
  if (props.task) emit('remove', props.task.id, date)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t(task ? 'calendar.task.edit' : 'calendar.day.add')" :dirty="dirty && ready" @save="save">
    <form class="form" data-part="task-sheet" @submit.prevent="save">
      <TextField v-model="form.name" :label="t('calendar.task.name')" :placeholder="t('calendar.task.namePlaceholder')" />
      <TextField v-model="form.date" type="date" class="when" :label="t(form.repeat === NONE ? 'calendar.task.date' : 'calendar.task.since')" />
      <div>
        <div class="two when">
          <TextField v-model="start" type="time" :label="t('calendar.task.time')" />
          <TextField v-model="form.end" type="time" :label="t('calendar.task.end')" :disabled="!form.time" />
        </div>
        <p v-if="long" class="hint">{{ long }}</p>
      </div>
      <ChipPick :label="t('calendar.repeat.label')" :options="repeats" :picked="[form.repeat]" @change="form.repeat = $event[0]" />
      <div>
        <ChipPick :label="t('calendar.lead.label')" :options="leads" :picked="[form.remind]" @change="form.remind = $event[0]" />
        <p v-if="form.remind >= 0" class="hint">{{ t(form.time ? 'calendar.lead.hint' : 'calendar.lead.hintMorning') }}</p>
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
  <ModalDialog
    v-model:open="asking" danger :title="t('calendar.task.removeTitle', { name: task?.name })" :message="task?.repeat ? t('calendar.task.removeRepeat') : undefined"
    :confirm-text="t(task?.repeat ? 'calendar.task.removeAll' : 'common.delete')" :extra-text="task?.repeat ? t('calendar.task.removeOne') : undefined"
    @confirm="remove()" @extra="remove(task?.date)"
  />
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 14px; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .hint { margin-top: 6px; font-size: 11.5px; line-height: 1.5; opacity: 0.75; }
  .actions { display: flex; gap: 10px; }
  .when :deep(input) { position: relative; min-width: 0; }
  /* 點欄位哪裡都能開選單；瀏覽器自己的小圖示是黑的，深色底上看不清楚。 */
  .when :deep(input::-webkit-calendar-picker-indicator) { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
}
</style>
