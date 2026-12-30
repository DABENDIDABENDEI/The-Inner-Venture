<script setup lang="ts">
// 專注記錄：照日期分組，點一筆可以刪除。
import { computed, ref } from 'vue'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, EmptyState, GlassCard, Icon, ListRow, ModalDialog, showToast } from '@/ui'
import type { PomodoroRepo } from '../data/repo'
import { byDay, dayOf, totalOf } from '../logic/records'
import type { PomoRecord } from '../types'

const { t } = useI18n()
const { data, loading, error, reload, refresh } = useRepoQuery<PomodoroRepo, PomoRecord[]>('pomodoro', (r) => r.listRecords())
const days = computed(() => byDay(data.value ?? []))
const today = computed(() => totalOf(data.value ?? [], dayOf(Date.now())))
const all = computed(() => (data.value ?? []).reduce((n, r) => n + r.minutes, 0))
const picked = ref<PomoRecord>()
const asking = computed({ get: () => !!picked.value, set: (on) => { if (!on) picked.value = undefined } })
const subtitle = (r: PomoRecord): string => [formatTime(new Date(r.at)), r.name, r.full ? '' : t('pomodoro.history.early')].filter(Boolean).join(' · ')

async function remove(): Promise<void> {
  const id = picked.value?.id
  if (!id) return
  try {
    await (await loadRepo<PomodoroRepo>('pomodoro')).removeRecord(id)
    await refresh()
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="pomodoro-history" feature="pomodoro" :title="t('pomodoro.history.title')" back-to="/app/pomodoro/home">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!days.length" :text="t('pomodoro.history.empty')" />
      <div v-else class="col">
        <GlassCard class="sum" pad="16px">
          <div><b>{{ today.done }}</b><span>{{ t('pomodoro.history.rounds') }}</span></div>
          <div><b>{{ today.minutes }}</b><span>{{ t('pomodoro.history.today') }}</span></div>
          <div><b>{{ all }}</b><span>{{ t('pomodoro.history.all') }}</span></div>
        </GlassCard>
        <section v-for="d in days" :key="d.day">
          <h2><span>{{ formatMonthDayWeekday(new Date(d.rows[0].at)) }}</span><span>{{ t('pomodoro.history.dayTotal', { n: d.minutes }) }}</span></h2>
          <ListRow v-for="r in d.rows" :key="r.id" as="button" type="button" :title="r.task || t('pomodoro.focus')" :subtitle="subtitle(r)" :aria-label="t('pomodoro.history.remove')" @click="picked = r">
            <template #trail><span class="min">{{ t('pomodoro.options.minutes', { n: r.minutes }) }}</span><Icon name="trash" :size="16" /></template>
          </ListRow>
        </section>
      </div>
    </AsyncBlock>
    <ModalDialog v-model:open="asking" :title="t('pomodoro.history.removeTitle')" :message="t('pomodoro.history.removeBody')" danger @confirm="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .col, section { display: flex; flex-direction: column; gap: 10px; }
  .col { gap: 18px; }
  .sum { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); text-align: center; }
  .sum div { display: flex; flex-direction: column; gap: 2px; }
  .sum b { font-size: 26px; font-weight: var(--weight-thin); font-variant-numeric: tabular-nums; }
  .sum span { font-size: 11.5px; opacity: 0.8; }
  h2 { display: flex; justify-content: space-between; padding: 0 4px; font-size: 13px; font-weight: var(--weight-regular); opacity: 0.85; }
  .min { margin-right: 8px; font-size: 13px; font-variant-numeric: tabular-nums; }
}
</style>
