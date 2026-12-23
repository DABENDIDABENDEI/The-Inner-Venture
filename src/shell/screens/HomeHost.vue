<script setup lang="ts">
// 依主畫面的大小選手機版或寬畫面版。只看尺寸，不分裝置；橫放的手機太矮，用手機版。
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { exitEdit } from '../customize/editMode'
import { surface } from '../layout/layoutStore'
import { surfaceFor } from '../layout/surface'
import HomeScreen from './HomeScreen.vue'
import WideHomeScreen from './WideHomeScreen.vue'

const el = ref<HTMLElement | null>(null)
const ready = ref(false)
let ro: ResizeObserver | undefined
function measure(): void {
  if (!el.value) return
  const next = surfaceFor(el.value.clientWidth, el.value.clientHeight)
  // 兩邊的排版不同，換過去時先離開編輯，免得改到另一份。
  if (next !== surface.value) exitEdit()
  surface.value = next
  ready.value = true
}
onMounted(() => {
  measure()
  if (!el.value || typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(measure)
  ro.observe(el.value)
})
onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div ref="el" class="host">
    <template v-if="ready">
      <WideHomeScreen v-if="surface === 'wide'" />
      <HomeScreen v-else />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .host { height: 100%; }
}
</style>
