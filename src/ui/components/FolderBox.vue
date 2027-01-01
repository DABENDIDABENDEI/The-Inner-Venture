<script setup lang="ts">
// 資料夾：分頁和下面的面板是同一塊，相接的地方是圓的。短信、我的音樂、美化、今日計劃共用。
// items 是可以切換的分頁；只有一個標題時給 title，tail 放標題那一排右邊的按鈕。corner：右上角的圓形按鈕（頭像），面板會把它包起來；head：分頁上面的內容。
// side：寬螢幕時分頁排在左邊。顏色用 --folder-bg、--folder-line、--folder-ink 改。
import { ref } from 'vue'
import { useFolderShape } from '../composables/useFolderShape'
import FolderTabs, { type FolderTab } from './FolderTabs.vue'

const model = defineModel<string>({ default: '' })
withDefaults(defineProps<{ items?: FolderTab[]; label?: string; title?: string; icons?: boolean; fill?: boolean; side?: boolean }>(), { items: undefined, label: '', title: '' })
const root = ref<HTMLElement>()
const inside = ref<HTMLElement>()
const corner = ref<HTMLElement>()
const { path, square } = useFolderShape({ root, inside, corner }, () => model.value)
</script>

<template>
  <div ref="root" class="folder" :class="{ side }" data-part="folder">
    <span class="blur" aria-hidden="true" :style="{ clipPath: path ? `path('${path}')` : undefined }" />
    <svg class="shape" aria-hidden="true"><path :d="path" /></svg>
    <div v-if="$slots.head" class="head"><slot name="head" /></div>
    <FolderTabs v-if="items" v-model="model" class="tabs" :items="items" :label="label" :icons="icons" :fill="fill" :side="side" />
    <div v-else-if="title || $slots.title" class="tabs one"><h2 data-state="on"><slot name="title">{{ title }}</slot></h2><slot name="tail" /></div>
    <div v-if="$slots.corner" ref="corner" class="corner"><slot name="corner" /></div>
    <div ref="inside" class="inside" :data-start="square.start || undefined" :data-end="square.end || undefined"><slot /></div>
  </div>
</template>

<style scoped>
@layer components {
  .folder { position: relative; isolation: isolate; min-width: 0; display: grid; grid-template: 'head corner' auto 'tabs corner' auto 'inside inside' minmax(0, 1fr) / minmax(0, 1fr) auto; }
  .shape, .blur { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; pointer-events: none; }
  .shape { overflow: visible; filter: var(--shape-glow, none); }
  .shape path { fill: var(--folder-bg, var(--panel-bg)); stroke: var(--folder-line, var(--glass-border)); }
  .blur { backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); }
  .head { grid-area: head; min-width: 0; align-self: end; }
  .tabs { grid-area: tabs; min-width: 0; }
  .one { height: 46px; display: flex; align-items: center; justify-content: space-between; }
  .one h2 { width: max-content; max-width: 100%; height: 46px; padding: 0 22px; display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; letter-spacing: 1px; color: var(--folder-ink, inherit); }
  /* 圓的中心比面板上緣高一點，頭像有一小截壓在面板上。 */
  .corner { --r: calc(var(--knob, 84px) / 2); grid-area: corner; align-self: end; z-index: 2; width: var(--knob, 84px); aspect-ratio: 1; margin: 0 0 calc(var(--knob-rise, 20px) - var(--r)) 22px; display: grid; place-items: center; }
  .inside { --folder-round: var(--radius-panel, 26px); grid-area: inside; position: relative; z-index: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border-radius: 26px; }
  .inside[data-start] { border-top-left-radius: 0; }
  .inside[data-end] { border-top-right-radius: 0; }
  @container phone (min-width: 1000px) {
    .side { grid-template: 'corner inside' auto 'head inside' auto 'tabs inside' minmax(0, 1fr) / var(--folder-side, 220px) minmax(0, 1fr); column-gap: 24px; }
    .side .corner { margin: 0 0 12px; }
    .side .head { padding-bottom: 14px; }
  }
}
</style>
