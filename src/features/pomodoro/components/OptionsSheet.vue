<script setup lang="ts">
// 專注設定：在做什麼（可以選今天的計劃）、每輪多久、休息多久、幾輪後休息久一點、要不要自動接著開始。
import { computed, reactive, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, Icon, TextField, ToggleSwitch, useDraft } from '@/ui'
import { dayOf } from '../logic/records'
import type { Plan, PomoOptions } from '../types'
import MinutePick from './MinutePick.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ value: PomoOptions; plans: Plan[] }>()
const emit = defineEmits<{ save: [PomoOptions] }>()
const { t } = useI18n()
const form = reactive<PomoOptions>({ ...props.value })
const { dirty, mark } = useDraft(() => form)
watch(open, (on) => {
  if (!on) return
  Object.assign(form, { plan: undefined }, props.value)
  mark()
}, { immediate: true })

const FOCUS = [15, 25, 45, 60]
const REST = [5, 10, 15]
const ROUNDS = 4
/** 自己改了名稱就不再是那一件計劃。 */
const task = computed({
  get: () => form.task,
  set: (v: string) => {
    form.task = v
    if (v !== props.plans.find((p) => p.id === form.plan?.id)?.name) form.plan = undefined
  },
})
function choose(plan: Plan): void {
  const on = form.plan?.id === plan.id
  form.plan = on ? undefined : { id: plan.id, date: dayOf(Date.now()) }
  form.task = on ? '' : plan.name
}
const far = computed({ get: () => form.every > 0, set: (on: boolean) => { form.every = on ? ROUNDS : 0 } })
function save(): void {
  emit('save', { ...form })
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('pomodoro.options.title')" :dirty="dirty" @save="save">
    <form id="pomo-options" class="form" @submit.prevent="save">
      <TextField v-model="task" :label="t('pomodoro.options.task')" :placeholder="t('pomodoro.options.taskHint')" />
      <div v-if="plans.length" class="plans" role="group" :aria-label="t('pomodoro.plan.title')">
        <span class="cap">{{ t('pomodoro.plan.title') }}</span>
        <button v-for="p in plans" :key="p.id" type="button" :aria-pressed="form.plan?.id === p.id" :data-plan="p.id" @click="choose(p)"><Icon :name="form.plan?.id === p.id ? 'check' : 'plus'" :size="14" /><span>{{ p.name }}</span><small v-if="p.time">{{ p.time }}</small></button>
      </div>
      <MinutePick v-model="form.focus" of="focus" :label="t('pomodoro.options.focus')" :picks="FOCUS" />
      <MinutePick v-model="form.rest" of="rest" :label="t('pomodoro.options.rest')" :picks="REST" />
      <div class="box">
        <div class="line"><span>{{ t('pomodoro.options.long') }}</span><ToggleSwitch v-model="far" :label="t('pomodoro.options.long')" /></div>
        <p class="hint">{{ t('pomodoro.options.longHint') }}</p>
        <template v-if="far">
          <MinutePick v-model="form.every" of="every" :label="t('pomodoro.options.every')" :step="1" :unit="t('pomodoro.options.rounds')" />
          <MinutePick v-model="form.long" of="long" :label="t('pomodoro.options.longMinutes')" />
        </template>
      </div>
      <div class="box">
        <div class="line"><span>{{ t('pomodoro.options.auto') }}</span><ToggleSwitch v-model="form.auto" :label="t('pomodoro.options.auto')" /></div>
        <p class="hint">{{ t('pomodoro.options.autoHint') }}</p>
      </div>
    </form>
    <template #actions><GlassButton block type="submit" form="pomo-options">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 16px; }
  .plans { display: flex; flex-wrap: wrap; gap: 8px; }
  .cap { width: 100%; font-size: 12px; opacity: 0.8; }
  .plans button { max-width: 100%; min-height: 40px; padding: 0 14px 0 10px; display: flex; align-items: center; gap: 6px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; font-size: 13.5px; }
  .plans button > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .plans button[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  small { flex: none; font-size: 12px; opacity: 0.8; font-variant-numeric: tabular-nums; }
  .box { display: flex; flex-direction: column; gap: 6px; padding-top: 14px; border-top: 1px solid var(--hairline); }
  .line { min-height: 40px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13.5px; }
  .hint { font-size: 12px; line-height: 1.6; opacity: 0.8; }
}
</style>
