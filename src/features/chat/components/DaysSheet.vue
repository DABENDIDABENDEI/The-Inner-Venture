<script setup lang="ts">
// 陪伴第幾天：看下一個紀念日，或把開始的日子改成你們自己的。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, useDraft } from '@/ui'
import { dayCount, fromInput, nextMark, toInput } from '../logic/days'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ since?: number }>()
const emit = defineEmits<{ save: [since: number] }>()
const { t } = useI18n()
const date = ref('')
const { dirty, mark } = useDraft(() => date.value)
watch([open, () => props.since], () => {
  date.value = props.since ? toInput(props.since) : ''
  mark()
}, { immediate: true })

const picked = computed(() => fromInput(date.value))
const day = computed(() => picked.value && dayCount(picked.value))
const next = computed(() => day.value && nextMark(day.value))

function save(): void {
  if (!picked.value) return
  emit('save', picked.value)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.days.title')" :dirty="dirty && !!picked" @save="save">
    <div class="days" data-set="days">
      <p v-if="day" class="count">{{ t('chat.days.nth', { n: day }) }}</p>
      <p v-if="next">{{ next.left ? t('chat.days.next', { n: next.left, day: next.day }) : t('chat.days.today', { day: next.day }) }}</p>
      <TextField v-model="date" type="date" :label="t('chat.days.since')" />
      <p v-if="date && !picked" role="alert">{{ t('chat.days.future') }}</p>
      <p>{{ t('chat.days.hint') }}</p>
    </div>
    <template #actions>
      <GlassButton block :disabled="!dirty || !picked" @click="save">{{ t('common.save') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .days { display: flex; flex-direction: column; gap: 12px; }
  p { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .count { font: 700 26px/1.3 'Noto Serif TC', 'PMingLiU', serif; color: var(--text); }
  .days :deep(input) { position: relative; min-width: 0; }
  /* 點欄位哪裡都能開日曆；瀏覽器自己的小圖示是黑的，深色底上看不清楚。 */
  .days :deep(input::-webkit-calendar-picker-indicator) { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
}
</style>
