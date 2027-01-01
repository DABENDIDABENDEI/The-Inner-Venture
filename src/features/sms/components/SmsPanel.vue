<script setup lang="ts">
// 分頁下面的面板：說明、一天一疊的短信，日期在往下滑時留在上面。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { EmptyState, Icon, useKeepScroll } from '@/ui'
import ThreadRow from './ThreadRow.vue'
import type { DayGroup } from '../logic/groupByDay'

defineProps<{ groups: DayGroup[]; note?: string; blocked: boolean }>()
const emit = defineEmits<{ open: [string]; unblock: [string] }>()
const { t } = useI18n()
const scroller = ref<HTMLElement>()
useKeepScroll(scroller)

function dayLabel(g: DayGroup): string {
  if (g.kind === 'date') return ''
  return t(`sms.day.${g.kind}`, { w: t(`sms.weekdays.${g.weekday}`) })
}
</script>

<template>
  <section role="tabpanel" class="panel">
    <div ref="scroller" class="scroll">
      <div v-if="note" class="note"><Icon :name="blocked ? 'shield' : 'info'" :size="16" /><span>{{ note }}</span></div>
      <template v-for="g in groups" :key="g.key">
        <div class="day"><span class="date">{{ g.month }}/{{ g.day }}</span><span class="dname">{{ dayLabel(g) }}</span></div>
        <div class="stack"><ThreadRow v-for="th in g.threads" :key="th.id" :thread="th" @open="emit('open', th.id)" @unblock="emit('unblock', th.id)" /></div>
      </template>
      <EmptyState v-if="!groups.length" :text="blocked ? t('sms.noneBlocked') : t('sms.allRead')" />
    </div>
    <slot />
  </section>
</template>

<style scoped>
@layer features {
  .panel { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .scroll { min-height: 0; flex: 1; overflow-y: auto; padding: 0 10px 76px; }
  @container phone (max-height: 480px) {
    .panel { overflow-y: auto; padding-inline: 10px; }
    .scroll { display: contents; }
    .panel > :deep(*) { flex-shrink: 0; }
  }
  .note {
    margin: 12px 4px 2px; padding: 10px 12px; border-radius: 16px; display: flex; gap: 10px; align-items: flex-start;
    border: 1px dashed var(--sms-accent-line); background: var(--sms-note-bg); color: var(--sms-note-ink); font-size: 11.5px; line-height: 1.6;
  }
  .day {
    position: sticky; top: 8px; z-index: 1; width: max-content; margin: 12px 0 8px; padding: 3px 12px 4px; display: flex; align-items: baseline; gap: 8px;
    border-radius: 15px; background: var(--sms-stick);
  }
  .stack { overflow: hidden; border: 1px solid var(--row-border); border-radius: 20px; background: var(--row-bg); }
  .date { font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .dname { font-size: 11px; opacity: 0.65; }
}
</style>
