<script setup lang="ts">
// 選提示詞組。多到一排放不下時，還有內容的那一邊會淡出，右邊再加一個箭頭，點了往後滑。
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { Icon, SegmentTabs, type TabItem } from '@/ui'

const model = defineModel<string>({ required: true })
const props = defineProps<{ items: TabItem[]; label: string }>()
const tabs = useTemplateRef<InstanceType<typeof SegmentTabs>>('tabs')
const before = ref(false)
const after = ref(false)
const scroller = (): HTMLElement | undefined => tabs.value?.$el
let ro: ResizeObserver | undefined

function measure(): void {
  const el = scroller()
  if (!el) return
  // 留 2px，縮放後的小數不算還有內容。
  before.value = el.scrollLeft > 2
  after.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}
function forward(): void {
  const el = scroller()
  el?.scrollBy({ left: el.clientWidth * 0.7, behavior: 'smooth' })
}
onMounted(() => {
  measure()
  const el = scroller()
  if (!el || typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(measure)
  ro.observe(el)
})
onUnmounted(() => ro?.disconnect())
watch(() => props.items, measure, { flush: 'post' })
</script>

<template>
  <div class="presets">
    <SegmentTabs ref="tabs" v-model="model" :items="items" :label="label" class="strip" :class="{ before, after }" @scroll.passive="measure" />
    <!-- 只是給手指和滑鼠用的捷徑；鍵盤和報讀直接走到每個選項。 -->
    <button v-if="after" type="button" class="more" tabindex="-1" aria-hidden="true" @click="forward"><Icon name="back" :size="18" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .presets { position: relative; }
  .strip {
    --from: 0px; --to: 0px;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--from) calc(100% - var(--to)), transparent calc(100% - var(--to) / 2));
    mask-image: linear-gradient(90deg, transparent, #000 var(--from) calc(100% - var(--to)), transparent calc(100% - var(--to) / 2));
  }
  .strip.before { --from: 28px; }
  .strip.after { --to: 56px; }
  .more { position: absolute; top: 0; right: -8px; width: 40px; height: 100%; display: grid; place-items: center; transform: rotate(180deg); }
}
</style>
