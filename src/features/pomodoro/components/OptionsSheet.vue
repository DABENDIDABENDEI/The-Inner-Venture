<script setup lang="ts">
// 專注設定：在做什麼、每輪多久、休息多久、哪一種白噪音。
import { computed, reactive, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, SegPick, TextField, useDraft } from '@/ui'
import { NOISES, type PomoOptions } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ value: PomoOptions }>()
const emit = defineEmits<{ save: [PomoOptions] }>()
const { t } = useI18n()
const form = reactive<PomoOptions>({ ...props.value })
const { dirty, mark } = useDraft(() => form)
watch(open, (on) => {
  if (!on) return
  Object.assign(form, props.value)
  mark()
}, { immediate: true })

const minutes = (list: number[]) => list.map((n) => ({ v: String(n), label: String(n) }))
const picks = computed(() => ({ focus: minutes([15, 25, 45, 60]), rest: minutes([5, 10, 15]) }))
const asText = (key: 'focus' | 'rest') => computed({ get: () => String(form[key]), set: (v: string) => { form[key] = Number(v) } })
const focus = asText('focus')
const rest = asText('rest')
const noises = computed(() => NOISES.map((v) => ({ v, label: t(`pomodoro.noise.${v}`) })))
function save(): void {
  emit('save', { ...form })
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('pomodoro.options.title')" :dirty="dirty" @save="save">
    <form id="pomo-options" class="form" @submit.prevent="save">
      <TextField v-model="form.task" :label="t('pomodoro.options.task')" :placeholder="t('pomodoro.options.taskHint')" />
      <div class="line"><span>{{ t('pomodoro.options.focus') }}</span><SegPick v-model="focus" block :label="t('pomodoro.options.focus')" :options="picks.focus" /></div>
      <div class="line"><span>{{ t('pomodoro.options.rest') }}</span><SegPick v-model="rest" block :label="t('pomodoro.options.rest')" :options="picks.rest" /></div>
      <div class="line"><span>{{ t('pomodoro.whiteNoise') }}</span><SegPick v-model="form.noise" block :label="t('pomodoro.whiteNoise')" :options="noises" /></div>
    </form>
    <template #actions><GlassButton block type="submit" form="pomo-options">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 14px; }
  .line { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
}
</style>
