<script setup lang="ts">
// 載入功能的小組件。功能的依賴沒開時顯示「無法使用」，不報錯。
// 編輯模式時蓋一層透明按鈕：點一下打開自訂外觀，左上角可以刪掉；組件本身不會被點到。
// 尺寸（佔幾欄幾列）在編輯模式拖右下角的把手改，組件會收到 size prop 自己排版。
// 螢幕太矮時整頁用 --widget-zoom 一起縮小（HomeScreen 的 container query）。
import { computed, defineAsyncComponent } from 'vue'
import { missingRequirements, getFeature, type FeatureManifest, type WidgetDef, type WidgetSize } from '@/core/feature'
import { useI18n, joined } from '@/core/i18n'
import { GlassCard, Icon, LoadingState } from '@/ui'
import { persist } from '../router/recover'
import LoadFailed from './LoadFailed.vue'
import { useItemLook } from '../composables/useItemLook'
import PackDecor from '../packs/PackDecor.vue'
import { useWidgetResize } from '../composables/useWidgetResize'

const props = defineProps<{
  feature: FeatureManifest; widget: WidgetDef; size: WidgetSize; sizes: WidgetSize[]; itemKey: string; editing?: boolean; selected?: boolean
  /** 放在側邊欄：組件用 @container side-column 換成窄的排法。 */
  narrow?: boolean
}>()
defineEmits<{ pick: []; remove: [] }>()
const { t } = useI18n()
const missing = computed(() => missingRequirements(props.feature.id))
const missingNames = computed(() => joined(missing.value.map((id) => t(getFeature(id)?.name ?? id))))
const Comp = defineAsyncComponent({ loader: () => persist(props.widget.component), loadingComponent: LoadingState, errorComponent: LoadFailed })
const look = useItemLook(() => props.itemKey)
const name = computed(() => t(props.feature.name))
const resize = useWidgetResize(() => props.itemKey, () => props.sizes, () => props.size)
</script>

<template>
  <div
    data-part="widget" :data-feature="feature.id" :data-widget="widget.id" :data-home-key="itemKey" :data-pack="look.pack" :data-look="look.ownLook" class="slot"
    :class="[`s-${size}`, { custom: look.custom, nolabel: !look.label, narrow }]" :data-size="size"
    :data-state="selected ? 'selected' : editing ? 'editing' : undefined" :style="look.vars"
  >
    <PackDecor :pack="look.pack" :feature="feature.id" />
    <div class="body">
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
  .slot { position: relative; z-index: 0; min-width: 0; --state-pad: 16px 10px; }
  .narrow { container: side-column / inline-size; }
  .body { zoom: var(--widget-zoom, 1); }
  .s-2x2 { grid-column: span 2; }
  .s-4x1, .s-4x2, .s-4x4 { grid-column: 1 / -1; }
  .off { font-size: 12px; opacity: 0.8; text-align: center; }
  .custom {
    --glass-bw: var(--it-bw); --glass-border: var(--it-bc); --glass-bg: var(--it-bg); --glass-shadow: var(--it-shadow);
    --radius-panel: var(--it-radius); --radius-card: var(--it-radius); color: var(--it-color);
  }
  .cover { cursor: grab; position: absolute; inset: 0; z-index: 2; border-radius: var(--it-radius, var(--radius-panel)); }
  [data-state='selected'] .cover { outline: 1.5px dashed rgb(var(--ink-rgb) / 0.85); outline-offset: 5px; }
  .dot { position: absolute; z-index: 3; right: -3px; top: -3px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); box-shadow: var(--accent-glow); }
  .minus {
    position: absolute; z-index: 3; left: -8px; top: -8px; width: 24px; height: 24px; border-radius: 50%;
    background: var(--pill-bg); color: var(--pill-text); font-size: 16px; line-height: 1; text-shadow: none; box-shadow: 0 0 10px rgb(var(--halo-rgb) / 0.8);
    display: flex; align-items: center; justify-content: center;
  }
  .resize {
    position: absolute; z-index: 3; right: 1px; bottom: 1px; cursor: nwse-resize; width: 26px; height: 26px; border-radius: 50%; touch-action: none;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: 0 0 10px rgb(var(--halo-rgb) / 0.8);
    display: flex; align-items: center; justify-content: center;
  }
  /* 把手很小，在組件內保留 44px 的觸控範圍。 */
  .resize::after { content: ''; position: absolute; inset: -18px 0 0 -18px; }
  .nolabel :deep([data-part='widget-label']) { display: none; }
}
</style>
