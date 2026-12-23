<script setup lang="ts">
// 插入位置：五個位置擇一；只有「指定聊天深度」需要填深度。
import { computed } from 'vue'
import type { EntrySettings } from '@/core/prompt'
import { useI18n } from '@/core/i18n'
import ChoicePills from './ChoicePills.vue'
import NumberStepper from './NumberStepper.vue'

type Position = EntrySettings['position']
const position = defineModel<Position>('position', { required: true })
const depth = defineModel<number>('depth', { required: true })
const { t } = useI18n()
const order: readonly Position[] = ['prompt', 'beforeCard', 'afterCard', 'beforeChat', 'depth']
const options = computed(() => order.map((id) => ({ id, label: t('worldbook.positions.' + id) })))
</script>

<template>
  <section class="placement">
    <h3 class="name">{{ t('worldbook.fields.position') }}</h3>
    <ChoicePills v-model="position" :options="options" :label="t('worldbook.fields.position')" />
    <p class="hint">{{ t('worldbook.positionHints.' + position) }}</p>
    <div v-if="position === 'depth'" class="depth">
      <div class="depth-head">
        <span class="depth-name">{{ t('worldbook.fields.depth') }}</span>
        <NumberStepper v-model="depth" :label="t('worldbook.fields.depth')" :min="0" :max="9999" />
      </div>
      <p class="hint">{{ t('worldbook.depthHint') }}</p>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .placement { display: flex; flex-direction: column; gap: 10px; }
  .name { font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.85; }
  .hint { font-size: 11.5px; line-height: 1.6; opacity: 0.72; padding-inline: 2px; }
  .depth {
    display: flex; flex-direction: column; gap: 8px; margin-top: 2px; padding: 12px 14px;
    border-radius: 18px; border: 1px dashed var(--hairline); background: var(--ghost-bg);
  }
  .depth-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }
  .depth-name { font-size: 13px; }
}
</style>
