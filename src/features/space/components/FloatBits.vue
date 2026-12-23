<script setup lang="ts">
// 浮在動態上面的兩個按鈕：右下角發動態（拇指按得到；往下看的時候先收起來，不擋字），上面「有新動態」——新的不會自己插進來把畫面往下推。
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

defineProps<{ fresh: number }>()
const emit = defineEmits<{ compose: []; show: [] }>()
const { t } = useI18n()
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
onMounted(() => { main = button.value?.closest('main'); main?.addEventListener('scroll', onScroll, { passive: true }) })
onUnmounted(() => main?.removeEventListener('scroll', onScroll))
</script>

<template>
  <button v-if="fresh" type="button" class="new" @click="emit('show')"><Icon name="up" :size="16" />{{ t('space.newPosts', { n: fresh }) }}</button>
  <button ref="button" type="button" class="compose" :class="{ away }" :aria-label="t('space.compose')" @click="emit('compose')"><Icon name="edit" :size="22" /></button>
</template>

<style scoped>
@layer features {
  .compose { position: absolute; z-index: 3; right: max(18px, calc(50% - 372px)); bottom: calc(22px + var(--safe-bottom)); width: 52px; height: 52px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--ghost-border); background: var(--stick-bg); color: var(--text); box-shadow: 0 4px 14px rgb(var(--shadow-rgb) / 0.3); transition: transform 0.25s, opacity 0.25s; }
  .away:not(:focus-visible) { opacity: 0; transform: translateY(80px); pointer-events: none; }
  .compose:active { transform: scale(0.95); }
  .new { position: absolute; z-index: 3; left: 50%; top: calc(var(--screen-top) + 118px); height: 40px; display: inline-flex; align-items: center; gap: 6px; padding: 0 18px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); font-size: 13.5px; text-shadow: none; box-shadow: var(--pill-glow), 0 4px 14px rgb(var(--shadow-rgb) / 0.35); transform: translateX(-50%); animation: drop 0.3s ease-out; }
  @keyframes drop { from { opacity: 0; transform: translate(-50%, -16px); } }
  @media (prefers-reduced-motion: reduce) { .new { animation: none; } .compose { transition: none; } }
}
</style>
