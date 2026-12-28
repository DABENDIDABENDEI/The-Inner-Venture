<script setup lang="ts">
// 依主畫面的大小選手機版或寬畫面版。只看尺寸，不分裝置；橫放的手機太矮，用手機版。
// 主畫面第一次出現後就一直留著，開 App 時只是變透明、照樣排版，回來時不用重新載入和重排，畫面才不會跳。
import { onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { refreshKey } from '@/core/feature'
import { homeShown } from '../composables/useHomeShown'
import { closeCustom, editState, exitEdit } from '../customize/editMode'
import { surface } from '../layout/layoutStore'
import { surfaceFor } from '../layout/surface'
import HomeScreen from './HomeScreen.vue'
import WideHomeScreen from './WideHomeScreen.vue'

const el = ref<HTMLElement | null>(null)
const ready = ref(false)
let ro: ResizeObserver | undefined
function measure(): void {
  // 在 App 裡打字時鍵盤會把畫面壓矮，這時候換版面，回來就要整個重排。
  if (!el.value || !homeShown.value) return
  const next = surfaceFor(el.value.clientWidth, el.value.clientHeight)
  // 兩邊的排版不同，換過去時先離開編輯，免得改到另一份。
  if (next !== surface.value) exitEdit()
  surface.value = next
  ready.value = true
}
/** 每次回到主畫面加一，組件在背後重讀資料；從別的程式切回來也算，日期和天氣才不會停在離開的時候。 */
const visits = ref(0)
provide(refreshKey, visits)
watch(homeShown, (on) => {
  if (on) {
    measure()
    visits.value += 1
  } else if (editState.value === 'custom') closeCustom()
}, { flush: 'post' })
const onVisible = (): void => { if (homeShown.value && document.visibilityState === 'visible') visits.value += 1 }
onMounted(() => {
  measure()
  document.addEventListener('visibilitychange', onVisible)
  if (!el.value || typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(measure)
  ro.observe(el.value)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <div ref="el" class="host" :class="{ away: !homeShown }" :inert="!homeShown || undefined" :aria-hidden="!homeShown || undefined">
    <template v-if="ready">
      <WideHomeScreen v-if="surface === 'wide'" />
      <HomeScreen v-else />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  /* 固定自己一層、墊在 App 畫面下面。 */
  .host { position: absolute; inset: 0; z-index: -1; transform: translateZ(0); }
  /* 只能用透明度藏。display: none 會丟掉排版和捲動位置；visibility: hidden 在 iPhone 上會把畫好的內容清掉，
     回來時一塊一塊補畫，圖示的名字還會整排不見。 */
  .host.away { opacity: 0; pointer-events: none; }
}
</style>
