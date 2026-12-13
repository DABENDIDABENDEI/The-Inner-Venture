<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassCard, Icon, ThemeFlipButton } from '@/ui'
import OwnerSwitch from '../components/OwnerSwitch.vue'
import MonthGrid from '../components/MonthGrid.vue'
import DayDetail from '../components/DayDetail.vue'
import { useCalendarMonth } from '../composables/useCalendarMonth'

const { t } = useI18n()
const { owners, owner, ownerId, ym, selected, selectedDay, cells, loading, error, reload, go, today } = useCalendarMonth()
const isToday = computed(() => ym.value.year === today.getFullYear() && ym.value.month === today.getMonth() + 1 && selected.value === today.getDate())
const isFuture = computed(() => new Date(ym.value.year, ym.value.month - 1, selected.value) > today)
const ownerName = computed(() => (owner.value?.kind === 'char' ? owner.value.name : t('calendar.month.ownerSelf')))
</script>

<template>
  <AppScreen screen="calendar-month" feature="calendar" :title="t('calendar.month.title')" :scroll="true">
    <template #end><ThemeFlipButton /></template>
    <div class="bar">
      <OwnerSwitch v-model="ownerId" :owners="owners" />
      <div class="nav">
        <button type="button" class="arrow" :aria-label="t('calendar.month.prev')" @click="go(-1)"><Icon name="back" /></button>
        <span class="ym">{{ ym.year }} / {{ ym.month }}</span>
        <button type="button" class="arrow" :aria-label="t('calendar.month.next')" @click="go(1)"><Icon name="forward" /></button>
      </div>
    </div>
    <AsyncBlock :loading="loading && !cells.length" :error="error" @retry="reload">
      <GlassCard class="month" pad="12px 14px 14px" :aria-label="t('calendar.month.monthOf', { name: ownerName, month: ym.month })">
        <MonthGrid v-model:selected="selected" :cells="cells" :month="ym.month" :owner="owner" />
      </GlassCard>
      <GlassCard v-if="selectedDay" class="day" radius="card" pad="14px 16px">
        <DayDetail :record="selectedDay" :year="ym.year" :month="ym.month" :owner="owner" :is-today="isToday" :is-future="isFuture" />
      </GlassCard>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .nav { display: flex; align-items: center; gap: 2px; flex: none; }
  .arrow { width: 32px; height: 44px; display: flex; align-items: center; justify-content: center; }
  .ym { font-size: 19px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .month { margin-top: 14px; }
  .day { margin-top: 14px; margin-bottom: 8px; }
}
</style>
