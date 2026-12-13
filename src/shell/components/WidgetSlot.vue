<script setup lang="ts">
// 載入功能的小組件。功能的依賴沒開時顯示「無法使用」，不報錯。
import { computed, defineAsyncComponent } from 'vue'
import { missingRequirements, getFeature, type FeatureManifest, type WidgetDef } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassCard, LoadingState, ErrorState } from '@/ui'

const props = defineProps<{ feature: FeatureManifest; widget: WidgetDef }>()
const { t } = useI18n()
const missing = computed(() => missingRequirements(props.feature.id))
const missingNames = computed(() => missing.value.map((id) => t(getFeature(id)?.name ?? id)).join('、'))
const Comp = defineAsyncComponent({ loader: props.widget.component, loadingComponent: LoadingState, errorComponent: ErrorState })
</script>

<template>
  <div data-part="widget" :data-feature="feature.id" :data-widget="widget.id" class="slot" :class="`s-${widget.size}`">
    <GlassCard v-if="missing.length" class="off">{{ t('common.requiresMissing', { deps: missingNames }) }}</GlassCard>
    <Comp v-else />
  </div>
</template>

<style scoped>
@layer components {
  .slot { min-width: 0; }
  .s-2x2 { grid-column: span 2; }
  .s-4x1, .s-4x2, .s-4x4 { grid-column: 1 / -1; }
  .off { font-size: 12px; opacity: 0.8; text-align: center; }
}
</style>
