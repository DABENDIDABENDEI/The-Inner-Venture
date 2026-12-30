<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, CompanionSheet, GlassCard, Icon, ThemeFlipButton } from '@/ui'
import OwnerSwitch from '../components/OwnerSwitch.vue'
import MonthGrid from '../components/MonthGrid.vue'
import CycleSheet from '../components/CycleSheet.vue'
import DayDetail from '../components/DayDetail.vue'
import { useCalendarMonth } from '../composables/useCalendarMonth'

const { t } = useI18n()
const choosing = ref(false)
const cycling = ref(false)
const { visit, owners, owner, ownerId, ym, selected, selectedDay, cells, loading, error, reload, go, today, status, setPeriod, setBody } = useCalendarMonth()
const isToday = computed(() => ym.value.year === today.getFullYear() && ym.value.month === today.getMonth() + 1 && selected.value === today.getDate())
const isFuture = computed(() => new Date(ym.value.year, ym.value.month - 1, selected.value) > today)
const ownerName = computed(() => (owner.value?.kind === 'char' ? owner.value.name : t('calendar.month.ownerSelf')))
</script>

<template>
  <AppScreen screen="calendar-month" feature="calendar" :title="t('calendar.month.title')" :scroll="true">
    <template #end><ThemeFlipButton /></template>
    <div class="bar">
      <OwnerSwitch v-model="ownerId" :owners="owners" @pick="choosing = true" />
      <div class="nav">
        <button type="button" class="arrow" :aria-label="t('calendar.month.prev')" @click="go(-1)"><Icon name="back" /></button>
        <span class="ym">{{ ym.year }} / {{ ym.month }}</span>
        <button type="button" class="arrow" :aria-label="t('calendar.month.next')" @click="go(1)"><Icon name="forward" /></button>
      </div>
    </div>
    <AsyncBlock :loading="loading && !cells.length" :error="error" @retry="reload">
      <div class="split">
        <GlassCard class="month" pad="10px 12px 10px" :aria-label="t('calendar.month.monthOf', { name: ownerName, month: ym.month })">
          <MonthGrid v-model:selected="selected" :cells="cells" :month="ym.month" :owner="owner" />
        </GlassCard>
        <GlassCard v-if="selectedDay" class="day" radius="card" pad="12px 14px">
          <DayDetail
            :record="selectedDay" :year="ym.year" :month="ym.month" :owner="owner" :is-today="isToday" :is-future="isFuture"
            :status="status" @period="setPeriod" @body="setBody" @cycle="cycling = true"
          />
        </GlassCard>
      </div>
    </AsyncBlock>
    <CycleSheet v-model:open="cycling" @change="reload" />
    <CompanionSheet v-model:open="choosing" place="calendar" :title="t('calendar.month.changeWho')" :current="ownerId" @pick="visit" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .nav { display: flex; align-items: center; flex: none; }
  .arrow { width: 28px; height: 38px; display: flex; align-items: center; justify-content: center; }
  .arrow :deep(svg) { width: 18px; height: 18px; }
  .ym { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 0.5px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .month { margin-top: 8px; }
  .day { margin-top: 8px; margin-bottom: 4px; }
  /* 電腦：左右分欄，不要上下疊。 */
  @container phone (min-width: 1000px) {
    .split { margin-top: 12px; display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 16px; align-items: start; }
    .month, .day { margin: 0; --widget-pad: 18px; }
  }
}
</style>
