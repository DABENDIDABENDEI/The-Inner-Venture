<script setup lang="ts">
// 正在專注的計劃：打勾就是做完了，右邊換一件；還沒選時提醒今天還有幾個。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Plan } from '../types'

const props = defineProps<{ plan?: Plan; left: number }>()
const emit = defineEmits<{ tick: []; pick: [] }>()
const { t } = useI18n()
const hours = computed(() => [props.plan?.time, props.plan?.end].filter(Boolean).join('–'))
const sub = computed(() => [hours.value, props.plan?.focus ? t('pomodoro.plan.focused', { n: props.plan.focus }) : ''].filter(Boolean).join(' · '))
</script>

<template>
  <div v-if="plan || left" class="plan" data-part="focus-plan" :data-state="plan?.done ? 'done' : 'todo'">
    <template v-if="plan">
      <button type="button" role="checkbox" class="check" :aria-checked="plan.done" :aria-label="t(plan.done ? 'pomodoro.plan.todo' : 'pomodoro.plan.done', { name: plan.name })" @click="emit('tick')">
        <span><Icon v-if="plan.done" name="check" :size="14" :stroke-width="2.4" /></span>
      </button>
      <span class="text"><span class="name">{{ plan.name }}</span><span v-if="sub" class="sub">{{ sub }}</span></span>
      <button type="button" class="swap" @click="emit('pick')">{{ t('pomodoro.plan.change') }}</button>
    </template>
    <button v-else type="button" class="ask" @click="emit('pick')"><Icon name="checklist" :size="17" /><span class="text">{{ t('pomodoro.plan.left', { n: left }) }}</span><span class="go">{{ t('pomodoro.plan.pick') }}</span><Icon name="forward" :size="14" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .plan { flex: none; min-height: 46px; margin-top: 10px; display: flex; align-items: center; border: 1px solid var(--row-border); border-radius: 23px; background: var(--row-bg); font-size: 13.5px; }
  .check { width: 46px; height: 44px; flex: none; display: grid; place-items: center; color: inherit; }
  .check span { width: 24px; height: 24px; display: grid; place-items: center; border: 1.5px solid rgb(var(--ink-rgb) / 0.8); border-radius: 50%; }
  .plan[data-state='done'] .check span { border-color: var(--accent); background: var(--accent); color: var(--pill-text); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.4; }
  .name, .sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 11.5px; opacity: 0.8; font-variant-numeric: tabular-nums; }
  .plan[data-state='done'] .name { text-decoration: line-through; opacity: 0.75; }
  .swap { flex: none; height: 44px; padding: 0 16px; color: var(--accent); font-size: 13px; }
  .ask { flex: 1; min-width: 0; height: 44px; padding: 0 14px 0 16px; display: flex; align-items: center; gap: 9px; color: inherit; text-align: left; }
  .go { flex: none; color: var(--accent); font-size: 13px; }
}
</style>
