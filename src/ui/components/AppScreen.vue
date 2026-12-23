<script setup lang="ts">
// App 內頁的標準外框：頂欄＋可捲動內容。data-screen、data-feature 是美化用的掛鉤。
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { topLayer } from '../composables/useEscape'
import TopBar from './TopBar.vue'

// help：說明文字在語言檔裡的位置（{ intro, tips }）。不給時用「功能 id.help」，有這個 key 才顯示「?」。
const props = withDefaults(defineProps<{ screen: string; feature?: string; title: string; scroll?: boolean; backTo?: string; help?: string }>(), { scroll: true })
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
  <div :data-screen="screen" :data-feature="feature" class="screen">
    <TopBar :title="title" :help-key="helpKey" @back="goBack">
      <template #end><slot name="end" /></template>
    </TopBar>
    <slot name="top" />
    <main class="body" :class="{ scroll }"><slot /></main>
    <slot name="bottom" />
  </div>
</template>

<style scoped>
@layer components {
  .screen {
    position: relative; height: 100%; display: flex; flex-direction: column;
    padding: calc(var(--screen-top) + 8px) 20px calc(16px + var(--safe-bottom));
    text-shadow: var(--text-shadow);
  }
  .screen > :not(.body) { flex-shrink: 0; }
  .body { min-width: 0; flex: 1; min-height: 0; margin-top: 12px; }
  .scroll { overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain; }
  @container phone (max-height: 520px) {
    .screen { padding-block: calc(4px + var(--safe-top)) calc(6px + var(--safe-bottom)); }
    .body { margin-top: 4px; }
  }
  @container phone (max-width: 359px) { .screen { padding-inline: 12px; } }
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
