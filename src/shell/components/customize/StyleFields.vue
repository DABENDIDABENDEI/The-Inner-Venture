<script setup lang="ts">
// 「樣式」分頁：組件大小（只有組件）、邊框粗細、發光、底色濃度、圓角、三種顏色、底色樣式、顯示名稱。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import RangeField from './RangeField.vue'
import SwatchRow from './SwatchRow.vue'
import SegPick from './SegPick.vue'
import { SWATCHES, type ItemStyle, type WidgetSize } from '../../customize/styleModel'

const props = defineProps<{ value: ItemStyle; hideLabel?: boolean; widget?: boolean }>()
const emit = defineEmits<{ set: [patch: Partial<ItemStyle>] }>()
const { t } = useI18n()
function field<K extends keyof ItemStyle>(k: K) {
  return computed({ get: () => props.value[k], set: (v: ItemStyle[K]) => emit('set', { [k]: v } as Partial<ItemStyle>) })
}
const bw = field('bw'); const glow = field('glow'); const alpha = field('alpha'); const radius = field('radius')
const bc = field('bc'); const tint = field('tint'); const icon = field('icon'); const fill = field('fill'); const label = field('label')
const size = field('size')
const sizes = computed(() => (['auto', 's', 'm', 'l'] as WidgetSize[]).map((v) => ({ v, label: t(`shell.edit.sizes.${v}`) })))
const fills = computed(() => [{ v: 'grad' as const, label: t('shell.edit.fillGrad') }, { v: 'solid' as const, label: t('shell.edit.fillSolid') }])
</script>

<template>
  <div v-if="widget" class="size">
    <span class="pair"><span>{{ t('shell.edit.size') }}</span><SegPick v-model="size" :options="sizes" :label="t('shell.edit.size')" /></span>
    <span class="tip">{{ t('shell.edit.sizeHint') }}</span>
  </div>
  <div class="grid">
    <RangeField v-model="bw" :label="t('shell.edit.bw')" :min="0" :max="4" :step="0.5" unit=" px" />
    <RangeField v-model="glow" :label="t('shell.edit.glow')" :min="0" :max="30" />
    <RangeField v-model="alpha" :label="t('shell.edit.alpha')" :min="0" :max="100" :step="2" unit="%" />
    <RangeField v-model="radius" :label="t('shell.edit.radius')" :min="8" :max="40" unit=" px" />
  </div>
  <div class="sws">
    <SwatchRow v-model="bc" :label="t('shell.edit.bc')" :colors="SWATCHES.bc" />
    <SwatchRow v-model="tint" :label="t('shell.edit.tint')" :colors="SWATCHES.tint" />
    <SwatchRow v-model="icon" :label="t('shell.edit.iconColor')" :colors="SWATCHES.icon" />
  </div>
  <div class="foot">
    <span class="pair"><span>{{ t('shell.edit.fill') }}</span><SegPick v-model="fill" :options="fills" :label="t('shell.edit.fill')" /></span>
    <label v-if="!hideLabel" class="pair"><span>{{ t('shell.edit.showName') }}</span><input v-model="label" type="checkbox" class="cb"></label>
  </div>
</template>

<style scoped>
@layer components {
  .size { display: flex; flex-direction: column; gap: 4px; padding-bottom: 10px; border-bottom: 1px solid var(--hairline); font-size: 12.5px; }
  .size .pair { justify-content: space-between; }
  .tip { font-size: 10.5px; opacity: 0.7; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 18px; }
  .sws { display: flex; flex-direction: column; gap: 8px; }
  .foot { display: flex; align-items: center; justify-content: space-between; min-height: 40px; padding-top: 4px; border-top: 1px solid var(--hairline); font-size: 12.5px; }
  .pair { display: flex; align-items: center; gap: 8px; }
  .cb { width: 20px; height: 20px; accent-color: #C8D7FF; }
}
</style>
