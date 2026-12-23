<script setup lang="ts">
// 排版：每排幾個 App、圖示大小、間距、要不要底部常用列和 App 名稱。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast, ToggleSwitch } from '@/ui'
import PanelHead from './PanelHead.vue'
import SegPick from '../customize/SegPick.vue'
import RangeField from '../customize/RangeField.vue'
import { desk } from '../../customize/store'
import { resetLayout } from '../../layout/layoutStore'

const { t } = useI18n()
const cols = computed({ get: () => String(desk.cols) as '4' | '5', set: (v: '4' | '5') => { desk.cols = Number(v) as 4 | 5 } })
const colOpts = computed(() => (['4', '5'] as const).map((v) => ({ v, label: t('shell.studio.colsN', { n: v }) })))
function reset(): void {
  resetLayout()
  showToast(t('shell.studio.layoutReset'))
}
</script>

<template>
  <PanelHead :title="t('shell.studio.tabs.layout')" whisper="layout" />
  <div class="row"><span>{{ t('shell.studio.cols') }}</span><SegPick v-model="cols" :options="colOpts" :label="t('shell.studio.cols')" /></div>
  <RangeField v-model="desk.iconSize" :label="t('shell.studio.iconSize')" :min="44" :max="72" unit=" px" />
  <RangeField v-model="desk.gap" :label="t('shell.studio.gap')" :min="4" :max="28" unit=" px" />
  <div class="row"><span>{{ t('shell.studio.showDock') }}</span><ToggleSwitch v-model="desk.dock" :label="t('shell.studio.showDock')" /></div>
  <div class="row"><span>{{ t('shell.studio.showLabels') }}</span><ToggleSwitch v-model="desk.labels" :label="t('shell.studio.showLabels')" /></div>
  <button type="button" class="reset" @click="reset">{{ t('shell.studio.resetLayout') }}</button>
</template>

<style scoped>
@layer components {
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; font-size: 12.5px; }
  .reset { align-self: flex-start; height: 34px; padding: 0 14px; border: 1px dashed var(--ghost-border); border-radius: 17px; font-size: 12px; color: inherit; opacity: 0.85; }
}
</style>
