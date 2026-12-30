<script setup lang="ts">
// 選送達時間：常用的幾個，或自己選日期和時間。at 是選好的時間，選得不對就是 undefined。
import { computed, ref, watch } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { TextField } from '@/ui'
import { customAt, presetAt, PRESETS, type Preset } from '../logic/when'

const at = defineModel<number | undefined>({ required: true })
const props = withDefaults(defineProps<{ start?: Preset }>(), { start: 'soon' })
const { t } = useI18n()
const pick = ref<Preset>(props.start)
const date = ref('')
const time = ref('08:00')
watch([pick, date, time], () => { at.value = pick.value === 'custom' ? customAt(date.value, time.value) : presetAt(pick.value) }, { immediate: true })
const note = computed(() => (pick.value === 'custom' && !at.value ? (date.value ? t('letters.when.bad') : '') : at.value && pick.value !== 'now' ? t('letters.when.at', { time: formatDateTime(new Date(at.value)) }) : ''))
</script>

<template>
  <div class="when" data-part="when">
    <h3>{{ t('letters.when.title') }}</h3>
    <div class="row" role="radiogroup" :aria-label="t('letters.when.title')">
      <button v-for="p in PRESETS" :key="p" type="button" role="radio" :aria-checked="pick === p" :data-when="p" @click="pick = p">{{ t(`letters.when.${p}`) }}</button>
    </div>
    <div v-if="pick === 'custom'" class="own"><TextField v-model="date" type="date" :label="t('letters.when.date')" /><TextField v-model="time" type="time" :label="t('letters.when.time')" /></div>
    <p v-if="note">{{ note }}</p>
  </div>
</template>

<style scoped>
@layer features {
  .when { display: grid; gap: 10px; }
  h3 { margin: 0; font-size: 14px; font-weight: 500; }
  p { margin: 0; font-size: 12.5px; color: var(--text-soft); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row button { min-height: 44px; padding: 0 16px; font-size: 14px; border: 1px solid var(--ghost-border); border-radius: 22px; background: var(--ghost-bg); }
  .row [aria-checked='true'] { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .own { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
}
</style>
