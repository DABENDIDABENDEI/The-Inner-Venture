<script setup lang="ts">
// 新增組件裡的一張卡：先選尺寸，下面是那個尺寸的實際樣子，按「加到桌面」放一份到目前這一頁。
import { computed, defineAsyncComponent, ref } from 'vue'
import { type FeatureManifest, type WidgetDef, type WidgetSize } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { ErrorState, GlassButton, Icon, LoadingState, type IconName } from '@/ui'
import PackDecor from '../../packs/PackDecor.vue'
import { deskPack } from '../../customize/store'
import SegPick from '../customize/SegPick.vue'
import { sizesOf } from '../../composables/useHomeItems'

const props = defineProps<{ feature: FeatureManifest; widget: WidgetDef; count: number }>()
const emit = defineEmits<{ add: [size: WidgetSize] }>()
const { t } = useI18n()
const sizes = computed(() => sizesOf(props.widget))
const size = ref<WidgetSize>(props.widget.size)
const ORDER: WidgetSize[] = ['2x2', '4x1', '4x2', '4x4']
const options = computed(() => ORDER.filter((v) => sizes.value.includes(v)).map((v) => ({ v, label: t(`shell.edit.sizeNames.${v}`) })))
const name = computed(() => t(props.feature.name))
const Comp = defineAsyncComponent({ loader: props.widget.component, loadingComponent: LoadingState, errorComponent: ErrorState })
</script>

<template>
  <section class="card" data-part="widget-pick" :data-widget="`${feature.id}/${widget.id}`">
    <header class="head">
      <Icon :name="(feature.icon ?? 'puzzle') as IconName" :size="16" />
      <span class="name">{{ name }}<small v-if="count" class="count">{{ t('shell.edit.onDesk', { n: count }) }}</small></span>
      <SegPick v-if="sizes.length > 1" v-model="size" :options="options" :label="t('shell.edit.pickSize', { name })" />
    </header>
    <div class="prev" :data-look="deskPack" aria-hidden="true">
      <div class="slot" :class="`s-${size}`" :data-pack="deskPack" :data-feature="feature.id">
        <PackDecor :pack="deskPack" :feature="feature.id" />
        <Comp :size="size" inert />
      </div>
    </div>
    <GlassButton variant="ghost" size="sm" block @click="emit('add', size)">
      <Icon name="plus" :size="16" />{{ t('shell.edit.addThis') }}
    </GlassButton>
  </section>
</template>

<style scoped>
@layer components {
  .card { display: flex; flex-direction: column; gap: 10px; padding: 12px 0 14px; border-bottom: 1px solid var(--hairline); }
  .head { display: flex; align-items: center; gap: 8px; min-height: 34px; }
  .name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .count { margin-left: 6px; font-size: 11px; opacity: 0.7; }
  .prev { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; pointer-events: none; --widget-pad: 10px 14px; }
  .slot { position: relative; z-index: 0; margin-block: 10px; }
  .s-2x2 { grid-column: span 2; }
  .s-4x1, .s-4x2, .s-4x4 { grid-column: 1 / -1; }
}
</style>
