<script setup lang="ts">
// 寬畫面左側：時鐘，下面放使用者選的組件和 App，由上往下疊，放不下就自己捲動。
import { computed } from 'vue'
import { formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import type { ResolvedItem } from '../composables/useHomeItems'
import { useNow } from '../composables/useNow'
import { sideSize, sideSizes } from '../composables/useWidgetResize'
import { deskPack } from '../customize/store'
import { mascotOf } from '../packs/packs'
import SideApp from './SideApp.vue'
import WidgetSlot from './WidgetSlot.vue'

defineProps<{ items: ResolvedItem[]; editing?: boolean; selected?: string | null; dragging?: string | null }>()
defineEmits<{ pick: [key: string]; remove: [key: string] }>()
const { t } = useI18n()
const mascot = computed(() => mascotOf(deskPack.value))
const now = useNow()
const time = computed(() => formatTime(now.value))
const date = computed(() => formatMonthDayWeekday(now.value))
</script>

<template>
  <aside class="side" data-part="side-bar" :data-state="editing ? 'editing' : undefined">
    <header>
      <img v-if="mascot" :src="mascot" :data-art-set="deskPack" alt="" class="mascot">
      <time data-part="clock" class="clock">{{ time }}</time>
      <div data-part="date-line" class="date">{{ date }}</div>
    </header>
    <div class="page list" data-page="side" data-drag-scroll>
      <template v-for="i in items" :key="i.key">
        <WidgetSlot
          v-if="i.kind === 'widget'" narrow :feature="i.feature" :widget="i.widget" :size="sideSize(i.size, i.sizes)" :sizes="sideSizes(i.sizes)" :item-key="i.key"
          :data-dragging="dragging === i.key || undefined" :editing="editing" :selected="selected === i.key" @pick="$emit('pick', i.key)" @remove="$emit('remove', i.key)"
        />
        <SideApp
          v-else :app="i" :data-dragging="dragging === i.key || undefined" :editing="editing" :selected="selected === i.key"
          @pick="$emit('pick', i.key)" @remove="$emit('remove', i.key)"
        />
      </template>
      <p v-if="editing && !items.length" class="hint">{{ t('shell.edit.sideEmpty') }}</p>
    </div>
  </aside>
</template>

<style scoped>
@layer components {
  .side {
    display: flex; flex-direction: column; min-height: 0; padding: 18px 0 0; overflow: hidden;
    border: 1px solid var(--glass-border); border-radius: var(--radius-panel); background: var(--glass-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  header { position: relative; flex: none; padding: 0 24px 4px; }
  .mascot { position: absolute; right: 22px; top: 2px; width: 54px; }
  .clock { display: block; font-size: 46px; font-weight: var(--weight-thin); line-height: 1.05; text-shadow: var(--text-glow-soft); }
  .date { margin-top: 2px; font-size: 12.5px; letter-spacing: 1px; opacity: 0.85; }
  /* 上下留白給組件外面的小裝飾（熊耳、葉子）和刪除鈕；上下邊緣淡出，看得出可以捲。 */
  .list {
    --square-height: 164px; --widget-pad: 16px; --quote-size: 21px;
    flex: 1; min-height: 0; padding: 20px 14px; display: flex; flex-direction: column; gap: 18px; overflow: hidden auto; scrollbar-width: none;
    mask-image: linear-gradient(transparent, #000 14px calc(100% - 16px), transparent); -webkit-mask-image: linear-gradient(transparent, #000 14px calc(100% - 16px), transparent);
  }
  .list::-webkit-scrollbar { display: none; }
  .list > :deep(*) { flex: none; }
  .list > :deep([data-part='side-app'] + [data-part='side-app']) { margin-top: -14px; }
  .list > :deep([data-dragging]) { opacity: 0.25; }
  .side[data-state='editing'] .list > :deep([data-home-key]) { touch-action: none; cursor: grab; }
  .hint { margin: 0; flex: 1; display: grid; place-items: center; border: 1px dashed currentColor; border-radius: 20px; padding: 16px; text-align: center; font-size: 13px; opacity: 0.7; }
}
</style>
