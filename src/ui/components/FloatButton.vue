<script setup lang="ts">
// 浮在右下角的圓按鈕（發動態、寫短信、新增計劃），拇指按得到。away：往下看的時候先收起來，不擋字。
import { onMounted, onUnmounted, ref } from 'vue'
import type { IconName } from '../icons/paths'
import Icon from './Icon.vue'

const props = defineProps<{ icon: IconName; label: string; shy?: boolean }>()
const button = ref<HTMLElement>()
const away = ref(false)
let last = 0
function onScroll(e: Event): void {
  const y = (e.target as HTMLElement).scrollTop
  // 往下就收起來；要往回滑一段才出現，手指停下來的小回彈不算。
  if (y < 80) away.value = false
  else if (y > last + 8) away.value = true
  else if (y > last - 60) return
  else away.value = false
  last = y
}
let main: HTMLElement | null | undefined
onMounted(() => {
  if (!props.shy) return
  main = button.value?.closest('[data-screen]')?.querySelector('main')
  main?.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => main?.removeEventListener('scroll', onScroll))
</script>

<template>
  <button ref="button" type="button" class="float" :class="{ away }" data-part="float-button" :data-icon="icon" :aria-label="label"><Icon :name="icon" :size="22" /></button>
</template>

<style scoped>
@layer components {
  .float {
    position: absolute; z-index: 3; right: var(--float-right, 16px); bottom: var(--float-bottom, 16px); width: 52px; height: 52px; display: grid; place-items: center; border-radius: 50%;
    border: 1px solid var(--ghost-border); background: var(--stick-bg); color: var(--text); box-shadow: 0 4px 14px rgb(var(--shadow-rgb) / 0.3); transition: transform 0.25s, opacity 0.25s;
  }
  .away:not(:focus-visible) { opacity: 0; transform: translateY(80px); pointer-events: none; }
  .float:active { transform: scale(0.92); }
  /* 加號按下去時轉一下。 */
  .float :deep(svg) { transition: rotate 0.35s cubic-bezier(0.3, 1.5, 0.5, 1); }
  .float[data-icon='plus']:active :deep(svg) { rotate: 90deg; }
  @media (prefers-reduced-motion: reduce) { .float, .float :deep(svg) { transition: none; } }
}
</style>
