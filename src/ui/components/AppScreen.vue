<script setup lang="ts">
// App 內頁的標準外框：頂欄＋可捲動內容。data-screen、data-feature 是美化用的掛鉤。
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { topLayer } from '../composables/useEscape'
import TopBar from './TopBar.vue'

// bleed：內容貼到螢幕兩邊和底部（動態這種要滿版看的），左右留白由內容自己決定；手機上整頁換成實心的底（--read-bg）。
// frost：整頁背後墊一片毛玻璃，桌布的星星、魚和格線不會跟文字搶。整頁只有一層，內容再多也不會變慢。
// help：說明文字在語言檔裡的位置（{ intro, tips }）。不給時用「功能 id.help」，有這個 key 才顯示「?」。
const props = withDefaults(defineProps<{ screen: string; feature?: string; title: string; sub?: string; scroll?: boolean; backTo?: string; help?: string; bleed?: boolean; frost?: boolean }>(), { scroll: true })
const emit = defineEmits<{ back: [] }>()
const router = useRouter()
const { te } = useI18n()
const helpKey = computed(() => {
  const key = props.help ?? (props.feature ? `${props.feature}.help` : '')
  return key && te(`${key}.intro`) ? key : undefined
})

function goBack(): void {
  const layer = topLayer()
  if (layer) {
    layer.value = false
    return
  }
  emit('back')
  if (props.backTo && window.history.state?.back?.split('?')[0] !== props.backTo) router.replace(props.backTo)
  else if (window.history.state?.back) router.back()
  else router.replace('/')
}
</script>

<template>
  <div :data-screen="screen" :data-feature="feature" class="screen" :class="{ frost }">
    <TopBar :title="title" :sub="sub" :help-key="helpKey" @back="goBack">
      <template #lead><slot name="lead" /></template>
      <template v-if="$slots.sub" #sub><slot name="sub" /></template>
      <template #end><slot name="end" /></template>
    </TopBar>
    <slot name="top" />
    <main class="body" :class="{ scroll, bleed }"><slot /></main>
    <slot name="bottom" />
  </div>
</template>

<style scoped>
@layer components {
  .screen {
    position: relative; height: 100%; display: flex; flex-direction: column;
    --edge: 20px; --foot: calc(16px + var(--safe-bottom));
    padding: calc(var(--screen-top) + 2px) var(--edge) var(--foot);
    text-shadow: var(--text-shadow);
  }
  /* fixed：寬螢幕時內容置中，毛玻璃還是鋪滿整個畫面。 */
  .frost { z-index: 0; }
  .frost::before { content: ''; position: fixed; inset: 0; z-index: -1; background: var(--frost-bg); backdrop-filter: var(--frost-blur); -webkit-backdrop-filter: var(--frost-blur); pointer-events: none; }
  .screen > :not(.body) { flex-shrink: 0; }
  .body { min-width: 0; flex: 1; min-height: 0; margin-top: 8px; }
  .scroll { overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain; }
  @container phone (max-height: 520px) {
    .screen { --foot: calc(6px + var(--safe-bottom)); padding-top: calc(4px + var(--safe-top)); }
    .body { margin-top: 4px; }
  }
  @container phone (max-width: 359px) { .screen { --edge: 12px; } }
  .bleed { margin-inline: calc(var(--edge) * -1); }
  /* 手機上標題、分頁和內容是同一張紙，中間沒有分界。 */
  @container phone (max-width: 699px) { .screen:has(> .bleed) { background: var(--read-bg); text-shadow: none; } }
  .bleed:last-child { margin-bottom: calc(var(--foot) * -1); padding-bottom: var(--foot); }
  .scroll::-webkit-scrollbar { display: none; }
  .screen[data-feature] { font-weight: var(--weight-regular); }
  .screen[data-feature] :deep(:is(a, button, input, textarea):focus-visible) {
    outline: 2px solid var(--accent); outline-offset: -3px;
  }
  @media (hover: hover) and (pointer: fine) {
    .screen[data-feature] .scroll { scrollbar-width: auto; }
    .screen[data-feature] .scroll::-webkit-scrollbar { display: block; }
    .screen[data-feature] :deep(:is(a:hover > [data-part='glass-card'], button[data-part='glass-card']:hover, a:hover > [data-part='list-row'])) {
      border-color: var(--text);
    }
    .screen[data-feature] :deep(:is([data-part='button'], [data-part='switch'], [data-part='help-button'], [role='tab']):enabled:hover),
    .screen[data-feature] :deep(a[data-part='button']:hover) {
      outline: 2px solid var(--text-soft); outline-offset: -2px;
    }
  }
}
</style>
