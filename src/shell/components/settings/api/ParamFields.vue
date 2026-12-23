<script setup lang="ts">
// 生成參數。溫度和 Top P 可以關掉，關掉的不送給 API。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import type { GenParams } from '@/core/ai'
import { ToggleSwitch } from '@/ui'
import RangeField from '../../customize/RangeField.vue'

const props = defineProps<{ params: GenParams }>()
const { t } = useI18n()
const g = computed(() => props.params)
const k = (n: number): string => (n >= 1000 ? `${Math.round(n / 1024)}K` : String(n))
</script>

<template>
  <div class="params" data-part="api-params">
    <div class="p" :data-state="g.useTemperature ? 'on' : 'off'">
      <RangeField v-model="g.temperature" :label="t('shell.api.temperature')" :min="0" :max="2" :step="0.1" />
      <ToggleSwitch v-model="g.useTemperature" :label="t('shell.api.temperature')" />
    </div>
    <div class="p" :data-state="g.useTopP ? 'on' : 'off'">
      <RangeField v-model="g.topP" label="Top P" :min="0" :max="1" :step="0.05" />
      <ToggleSwitch v-model="g.useTopP" label="Top P" />
    </div>
    <div class="p">
      <RangeField v-model="g.maxTokens" :label="t('shell.api.maxTokens')" :min="256" :max="32768" :step="256" />
    </div>
    <p class="tip">{{ t('shell.api.maxTokensHint') }}</p>
    <div class="p">
      <RangeField v-model="g.contextLength" :label="t('shell.api.context', { n: k(g.contextLength) })" :min="4096" :max="200704" :step="4096" />
    </div>
    <div class="p row">
      <span class="text"><span>{{ t('shell.api.stream') }}</span><span class="tip">{{ t('shell.api.streamHint') }}</span></span>
      <ToggleSwitch v-model="g.stream" :label="t('shell.api.stream')" />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .params { display: flex; flex-direction: column; gap: 12px; padding: 14px var(--row-pad); }
  .p { display: flex; align-items: center; gap: 14px; }
  .p > :first-child { flex: 1; min-width: 0; }
  .p[data-state='off'] > :first-child { opacity: 0.45; }
  .row { font-size: 13.5px; }
  .text { display: flex; flex-direction: column; gap: 2px; }
  .tip { margin-top: -6px; font-size: 10.5px; opacity: 0.7; }
  .text .tip { margin-top: 0; }
}
</style>
