<script setup lang="ts">
// 選包裝：一排小圖，跟著紅包、轉帳、禮物換。
import { useI18n } from '@/core/i18n'
import { WRAPS, type DealKind, type Wrap } from '../types'
import WrapArt from './art/WrapArt.vue'

const model = defineModel<Wrap>({ required: true })
defineProps<{ kind: DealKind }>()
const { t } = useI18n()
</script>

<template>
  <div class="pick">
    <span class="label">{{ t('wallet.wrap.label') }}</span>
    <div class="row" role="radiogroup" :aria-label="t('wallet.wrap.label')">
      <button v-for="w in WRAPS" :key="w" type="button" role="radio" :aria-checked="model === w" :data-pick="w" @click="model = w"><WrapArt :kind="kind" :wrap="w" :size="46" /><span>{{ t(`wallet.wrap.${w}`) }}</span></button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .pick { display: grid; gap: 8px; }
  .label { font-size: 12.500px; color: var(--text-soft); }
  .row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
  button { min-width: 0; display: grid; justify-items: center; gap: 6px; padding: 9px 2px 7px; border-radius: 16px; font-size: 12px; white-space: nowrap; }
  button[aria-checked='true'] { background: var(--ghost-bg); box-shadow: inset 0 0 0 1.500px var(--accent); }
  button:active { scale: 0.95; }
}
</style>
