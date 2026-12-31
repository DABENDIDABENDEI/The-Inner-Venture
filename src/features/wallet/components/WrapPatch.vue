<script setup lang="ts">
// 一塊布章：貼紙白邊、粗外框、縫線、影子。卡片、內頁、表單和收藏冊都用這塊底。tab：旁邊露出一小截布標。
import type { DealKind, Wrap } from '../types'
import EdgeLine from './art/EdgeLine.vue'

withDefaults(defineProps<{ wrap: Wrap; tint: DealKind; as?: string; ground?: 'paper' | 'page' | 'tint'; tab?: 'left' | 'right'; gap?: number }>(), { as: 'div', ground: 'paper', gap: 6 })
</script>

<template>
  <component :is="as" class="patch" :data-wrap="wrap" :data-tint="tint" :data-ground="ground">
    <i class="halo" aria-hidden="true" /><i v-if="tab" class="tab" :data-side="tab" aria-hidden="true" /><i class="ground" aria-hidden="true" />
    <EdgeLine :gap="gap" class="edge" />
    <slot />
  </component>
</template>

<style scoped>
@layer features {
  .patch { --r: var(--w-r); --ground: var(--w-paper); position: relative; isolation: isolate; border-radius: var(--r); color: var(--w-text); text-shadow: none; }
  [data-ground='page'] { --ground: var(--tint-page); }
  [data-ground='tint'] { --ground: var(--w-weave), var(--tint); --seam: var(--w-thread); }
  .halo, .ground, .tab { position: absolute; border-radius: inherit; }
  .ground { z-index: -1; inset: 0; background: var(--ground); border: var(--w-rim) solid var(--w-line); }
  .halo { z-index: -3; inset: -3px; border-radius: calc(var(--r) + 3px); background: var(--w-halo); box-shadow: var(--w-drop); }
  .edge { z-index: -1; }
  .tab { z-index: -2; top: 50%; width: 20px; height: 44px; translate: 0 -50%; border: var(--w-rim) solid var(--w-line); border-radius: 7px; background: var(--w-weave), var(--tint); box-shadow: 0 0 0 2px var(--w-halo); }
  .tab[data-side='left'] { left: -9px; }
  .tab[data-side='right'] { right: -9px; }
  /* 郵票的齒孔。 */
  [data-wrap='stamp'] { filter: drop-shadow(0 3px 5px var(--w-cast)); }
  [data-wrap='stamp'] > .halo { inset: -6px; border-radius: 0; box-shadow: none; mask: conic-gradient(#000 0 0) center / calc(100% - 6px) calc(100% - 6px) no-repeat, radial-gradient(circle 3.200px, transparent 94%, #000) -5px -5px / 10px 10px round; }
  [data-wrap='stamp'] > .ground { border-width: 1.500px; }
}
</style>
