<script setup lang="ts">
// 畫板：可以畫，也可以拿來看對方畫的圖（一筆一筆出現）。座標永遠是 100×100，和畫面多大沒有關係。
import { computed, onUnmounted, ref, watch } from 'vue'
import { addPoint, pathOf, PENS, type Stroke } from '../logic/strokes'

const props = defineProps<{ strokes: Stroke[]; label: string; /** 可以畫 */ active?: boolean; pen: number; width: number; /** 一筆一筆出現 */ replay?: boolean }>()
const emit = defineEmits<{ draw: [stroke: Stroke] }>()
const el = ref<SVGSVGElement>()
const now = ref<Stroke>()
let finger = -1
const shown = ref(props.strokes.length)
let timer = 0
watch(() => props.strokes, (list, old) => {
  clearInterval(timer)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  // 只在換成一張新的圖時才慢慢畫出來；重新打開時直接看到整張。
  if (!props.replay || calm || !list.length || !old || list.length === old.length + 1) { shown.value = list.length; return }
  shown.value = 0
  timer = window.setInterval(() => { shown.value += 1; if (shown.value >= list.length) clearInterval(timer) }, Math.max(60, Math.min(300, 4000 / list.length)))
})
onUnmounted(() => clearInterval(timer))
const visible = computed(() => [...props.strokes.slice(0, shown.value), ...(now.value ? [now.value] : [])])

function at(e: PointerEvent): [number, number] {
  const box = el.value!.getBoundingClientRect()
  return [((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100]
}
function down(e: PointerEvent): void {
  if (!props.active || now.value || e.button) return
  finger = e.pointerId
  el.value!.setPointerCapture(finger)
  now.value = { c: props.pen, w: props.width, p: [] }
  addPoint(now.value, ...at(e))
}
function move(e: PointerEvent): void {
  if (!now.value || e.pointerId !== finger) return
  // 手指動得快時，瀏覽器會把中間的點併在一起，全部拿出來線才順。
  for (const x of e.getCoalescedEvents?.() ?? [e]) addPoint(now.value, ...at(x))
}
function up(e: PointerEvent): void {
  if (!now.value || e.pointerId !== finger) return
  emit('draw', { ...now.value, p: [...now.value.p] })
  now.value = undefined
}
/** 送給 AI 的圖要用畫面上一樣的顏色。 */
const colors = (): { paper: string; pens: string[] } => {
  const css = getComputedStyle(el.value!)
  const of = (name: string): string => css.getPropertyValue(`--pen-${name}`).trim()
  return { paper: of('paper'), pens: PENS.map(of) }
}
defineExpose({ colors })
</script>

<template>
  <svg
    ref="el" class="pad" viewBox="0 0 100 100" data-part="draw-pad" data-gesture-lock :data-active="active || undefined" role="img" :aria-label="label"
    @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
  >
    <path v-for="(s, i) in visible" :key="i" :d="pathOf(s)" :data-pen="PENS[s.c]" :stroke-width="s.w" />
  </svg>
</template>

<style scoped>
@layer features {
  .pad { display: block; aspect-ratio: 1; border: 1px solid var(--glass-border); border-radius: var(--radius-card); background: var(--pen-paper); overflow: hidden; }
  .pad[data-active] { touch-action: none; cursor: crosshair; }
  path { fill: none; stroke: var(--pen-ink); stroke-linecap: round; stroke-linejoin: round; }
  [data-pen='red'] { stroke: var(--pen-red); }
  [data-pen='orange'] { stroke: var(--pen-orange); }
  [data-pen='green'] { stroke: var(--pen-green); }
  [data-pen='blue'] { stroke: var(--pen-blue); }
}
</style>
