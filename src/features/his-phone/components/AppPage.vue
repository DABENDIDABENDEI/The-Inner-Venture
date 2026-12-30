<script setup lang="ts">
// 他手機裡一個 App 的外框：大標題、內容、底部一排（拿去問他之類的）。
import { ref } from 'vue'
import { useKeepScroll } from '@/ui'

defineProps<{ title?: string; sub?: string }>()
const body = ref<HTMLElement>()
useKeepScroll(body)
</script>

<template>
  <div class="page">
    <div ref="body" class="scroll body">
      <header v-if="title" class="top"><h1>{{ title }}</h1><p v-if="sub">{{ sub }}</p></header>
      <slot />
    </div>
    <footer v-if="$slots.foot" class="foot"><slot name="foot" /></footer>
  </div>
</template>

<style scoped>
@layer features {
  .page { height: 100%; display: flex; flex-direction: column; }
  .scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; padding: 2px 18px 22px; }
  .scroll::-webkit-scrollbar { display: none; }
  .top { padding: 4px 2px 14px; }
  h1 { font-size: 31px; font-weight: 600; line-height: 1.25; }
  .top p { margin-top: 2px; font-size: 13px; color: rgb(var(--his-text-rgb) / 0.58); }
  .foot { flex: none; padding: 9px 16px 4px; display: flex; align-items: center; gap: 10px; border-top: 1px solid rgb(var(--his-text-rgb) / 0.09); }
}
</style>
