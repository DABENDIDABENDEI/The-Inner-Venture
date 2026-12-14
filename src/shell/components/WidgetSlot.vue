<script setup lang="ts">
// 載入功能的小組件。功能的依賴沒開時顯示「無法使用」，不報錯。
// 編輯模式時蓋一層透明按鈕：點一下打開自訂外觀，左上角可以刪掉；組件本身不會被點到。
// 大小用 zoom 縮放整個組件：寬度照樣填滿格子，字、留白和高度一起變小。
// 尺寸（佔幾欄幾列）是另一回事：編輯模式拖右下角的把手改，組件會收到 size prop 自己排版。
import { computed, defineAsyncComponent } from 'vue'
import { missingRequirements, getFeature, type FeatureManifest, type WidgetDef, type WidgetSize } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon, LoadingState, ErrorState } from '@/ui'
import { useItemLook } from '../composables/useItemLook'
import { useWidgetResize } from '../composables/useWidgetResize'

const props = defineProps<{
  feature: FeatureManifest; widget: WidgetDef; size: WidgetSize; sizes: WidgetSize[]; itemKey: string; editing?: boolean; selected?: boolean; index?: number
}>()
defineEmits<{ pick: []; remove: [] }>()
const { t } = useI18n()
const missing = computed(() => missingRequirements(props.feature.id))
const missingNames = computed(() => missing.value.map((id) => t(getFeature(id)?.name ?? id)).join('、'))
const Comp = defineAsyncComponent({ loader: props.widget.component, loadingComponent: LoadingState, errorComponent: ErrorState })
const look = useItemLook(() => props.itemKey)
const name = computed(() => t(props.feature.name))
const resize = useWidgetResize(() => props.itemKey, () => props.sizes, () => props.size)
</script>

<template>
  <div
    data-part="widget" :data-feature="feature.id" :data-widget="widget.id" :data-home-key="itemKey" class="slot"
    :class="[`s-${size}`, { custom: look.custom, wig: editing && !selected && !resize.active.value, odd: (index ?? 0) % 2, nolabel: !look.label }]" :data-size="size"
    :data-state="selected ? 'selected' : editing ? 'editing' : undefined" :style="look.vars"
  >
    <div class="body" :style="look.zoom ? { zoom: look.zoom } : undefined">
      <GlassCard v-if="missing.length" class="off">{{ t('common.requiresMissing', { deps: missingNames }) }}</GlassCard>
      <Comp v-else :size="size" :inert="editing || undefined" />
    </div>
    <template v-if="editing">
      <button type="button" class="cover" :aria-label="t('shell.edit.customize', { name })" @click="$emit('pick')" />
      <span v-if="look.touched" class="dot" aria-hidden="true" />
      <button v-if="!selected" type="button" class="minus" :aria-label="t('shell.edit.remove', { name })" @click="$emit('remove')">−</button>
      <button
        v-if="!selected && sizes.length > 1" type="button" class="resize" data-part="resize-handle" :aria-label="t('shell.edit.resize', { name })"
        @pointerdown="resize.onPointerdown"
      >
        <Icon name="resize" :size="13" />
      </button>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .slot { position: relative; min-width: 0; }
  .body { zoom: var(--widget-zoom, 1); }
  .s-2x2 { grid-column: span 2; }
  .s-4x1, .s-4x2, .s-4x4 { grid-column: 1 / -1; }
  .off { font-size: 12px; opacity: 0.8; text-align: center; }
  .custom {
    --glass-bw: var(--it-bw); --glass-border: var(--it-bc); --glass-bg: var(--it-bg); --glass-shadow: var(--it-shadow);
    --radius-panel: var(--it-radius); --radius-card: var(--it-radius); color: var(--it-color);
  }
  .cover { position: absolute; inset: 0; z-index: 2; border-radius: var(--it-radius, var(--radius-panel)); }
  [data-state='selected'] .cover { outline: 1.5px dashed rgba(232, 241, 242, 0.85); outline-offset: 5px; }
  .dot { position: absolute; z-index: 3; right: -3px; top: -3px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); box-shadow: var(--accent-glow); }
  .minus {
    position: absolute; z-index: 3; left: -8px; top: -8px; width: 24px; height: 24px; border-radius: 50%;
    background: var(--pill-bg); color: var(--pill-text); font-size: 16px; line-height: 1; text-shadow: none; box-shadow: 0 0 10px rgba(160, 185, 255, 0.8);
    display: flex; align-items: center; justify-content: center;
  }
  .resize {
    position: absolute; z-index: 3; right: -8px; bottom: -8px; width: 26px; height: 26px; border-radius: 50%; touch-action: none;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: 0 0 10px rgba(160, 185, 255, 0.8);
    display: flex; align-items: center; justify-content: center;
  }
  /* 把手很小，觸控範圍往外放大一圈。 */
  .resize::after { content: ''; position: absolute; inset: -10px; }
  .nolabel :deep([data-part='widget-label']) { display: none; }
  .wig { animation: wig-a 0.6s ease-in-out infinite alternate; }
  .wig.odd { animation-name: wig-b; }
  @keyframes wig-a { from { rotate: -0.8deg; } to { rotate: 0.6deg; } }
  @keyframes wig-b { from { rotate: 0.8deg; } to { rotate: -0.6deg; } }
  @media (prefers-reduced-motion: reduce) { .wig, .wig.odd { animation: none; } }
}
</style>
