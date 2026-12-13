<script setup lang="ts">
// 分頁下面的面板：說明、黏在頂部的日期標題、訊息列。
import { useI18n } from '@/core/i18n'
import { EmptyState, Icon } from '@/ui'
import ThreadRow from './ThreadRow.vue'
import type { DayGroup } from '../logic/groupByDay'

defineProps<{ groups: DayGroup[]; note?: string; blocked: boolean; first: boolean }>()
const emit = defineEmits<{ open: [string]; unblock: [string] }>()
const { t } = useI18n()

function dayLabel(g: DayGroup): string {
  if (g.kind === 'date') return ''
  return t(`sms.day.${g.kind}`, { w: t(`sms.weekdays.${g.weekday}`) })
}
</script>

<template>
  <section role="tabpanel" class="panel" :class="{ first }">
    <div class="scroll">
      <div v-if="note" class="note"><Icon :name="blocked ? 'shield' : 'info'" :size="16" /><span>{{ note }}</span></div>
      <template v-for="g in groups" :key="g.key">
        <div class="day"><span class="date">{{ g.month }}/{{ g.day }}</span><span class="dname">{{ dayLabel(g) }}</span></div>
        <ThreadRow v-for="th in g.threads" :key="th.id" :thread="th" @open="emit('open', th.id)" @unblock="emit('unblock', th.id)" />
      </template>
      <EmptyState v-if="!groups.length" :text="t('sms.allRead')" :whisper="t('sms.allReadWhisper')" />
    </div>
    <slot />
  </section>
</template>

<style scoped>
@layer features {
  .panel {
    position: relative; z-index: 1; flex: 1; min-height: 0; overflow: hidden; border-radius: 26px;
    border: 1px solid var(--sms-line); background: var(--sms-panel);
    box-shadow: inset 0 0 22px rgba(170, 190, 255, 0.1), 0 0 10px var(--sms-glow), 0 0 26px var(--sms-glow-soft);
    backdrop-filter: blur(24px) saturate(150%); -webkit-backdrop-filter: blur(24px) saturate(150%);
  }
  .first { border-top-left-radius: 0; }
  .scroll { height: 100%; overflow-y: auto; scrollbar-width: none; padding: 0 10px 92px; }
  .note {
    margin: 12px 4px 2px; padding: 10px 12px; border-radius: 16px; display: flex; gap: 10px; align-items: flex-start;
    border: 1px dashed var(--sms-accent-line); background: var(--sms-note-bg); color: var(--sms-note-ink); font-size: 11.5px; line-height: 1.6;
  }
  .day {
    position: sticky; top: 0; z-index: 1; margin: 0 -10px; padding: 14px 20px 6px; display: flex; align-items: baseline; gap: 8px;
    background: var(--sms-stick); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  }
  .date { font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .dname { font-size: 11px; opacity: 0.65; }
}
</style>
