<script setup lang="ts">
// 手機桌面一頁的格子。直放時每一項照 layout/cells 算出來的欄列擺，可以留空格；橫放的手機高度不夠，照順序排滿。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import AppIcon from './AppIcon.vue'
import WidgetSlot from './WidgetSlot.vue'
import type { ResolvedItem } from '../composables/useHomeItems'
import { boardOf } from '../layout/cellStore'
import { tracksOf } from '../layout/cells'

const props = defineProps<{ items: ResolvedItem[]; editing?: boolean; selected?: string | null; dragging?: string | null }>()
defineEmits<{ pick: [key: string]; remove: [key: string] }>()
const { t } = useI18n()
const board = computed(() => boardOf(props.items))
const tracks = computed(() => tracksOf(board.value))
const HEIGHT = { a: 'auto', e: 'minmax(var(--cell), auto)', h: 'minmax(var(--half), auto)' }
const rows = computed(() => tracks.value.map((k) => HEIGHT[k]).join(' ') || 'none')
/** 照看到的順序排，橫放和報讀的順序才對。 */
const shown = computed(() => props.items
  .map((item) => ({ item, at: board.value.get(item.key)! }))
  .sort((a, b) => a.at.r - b.at.r || a.at.c - b.at.c)
  .map(({ item, at }) => ({
    item, style: { '--area': `${at.r + 1} / ${at.c + 1} / span ${at.h} / span ${at.w}` },
    // 旁邊有圖示的半排組件跟著兩排圖示一樣高。
    fill: at.h === 2 && tracks.value.slice(at.r, at.r + 2).some((k) => k !== 'h'),
  })))
</script>

<template>
  <div class="grid" data-part="home-grid" :data-tracks="tracks.join('')" :style="{ '--rows': rows }">
    <template v-for="{ item, style, fill } in shown" :key="item.key">
      <WidgetSlot
        v-if="item.kind === 'widget'" :feature="item.feature" :widget="item.widget" :size="item.size" :sizes="item.sizes" :item-key="item.key" :data-dragging="dragging === item.key || undefined"
        :style="style" :class="{ fill }" :editing="editing" :selected="selected === item.key" @pick="$emit('pick', item.key)" @remove="$emit('remove', item.key)"
      />
      <AppIcon
        v-else :label="t(item.label)" :icon="item.icon" :to="item.to" :app-id="item.key" :data-dragging="dragging === item.key || undefined"
        :style="style" :editing="editing" :selected="selected === item.key" @pick="$emit('pick', item.key)" @remove="$emit('remove', item.key)"
      />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .grid { display: grid; grid-template-columns: repeat(var(--home-cols, 4), minmax(0, 1fr)); gap: 14px var(--home-gap, 12px); align-content: start; }
  @container phone not ((min-width: 540px) and (max-height: 480px)) {
    /* --cells：useFitPages 和 homeCells 用它認出這一頁是一格一格擺的。 */
    .grid { --cells: 1; --half: calc((var(--square) - var(--gap, 14px) - var(--row-extra, 0px)) / 2); grid-template-rows: var(--rows); }
    .grid > [data-home-key] { grid-area: var(--area); }
    .grid > :deep(.slot) { align-self: center; }
    .grid > :deep(.slot.fill) { align-self: stretch; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-height: var(--square); --square-height: 100%; }
    .grid > :deep(.slot.fill > .body) { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; }
  }
}
</style>
