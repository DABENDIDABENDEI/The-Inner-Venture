<script setup lang="ts">
// App 內頁的標準外框：頂欄＋可捲動內容。data-screen、data-feature 是美化用的掛鉤。
import { useRouter } from 'vue-router'
import TopBar from './TopBar.vue'

const props = withDefaults(defineProps<{ screen: string; feature?: string; title: string; scroll?: boolean; backTo?: string }>(), { scroll: true })
const emit = defineEmits<{ back: [] }>()
const router = useRouter()

function goBack(): void {
  emit('back')
  if (props.backTo) router.push(props.backTo)
  else if (window.history.state?.back) router.back()
  else router.push('/')
}
</script>

<template>
  <div :data-screen="screen" :data-feature="feature" class="screen">
    <TopBar :title="title" @back="goBack">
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
    padding: calc(max(var(--safe-top), 40px) + 12px) 20px calc(16px + var(--safe-bottom));
    text-shadow: var(--text-shadow);
  }
  .body { flex: 1; min-height: 0; margin-top: 12px; }
  .scroll { overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain; }
  .scroll::-webkit-scrollbar { display: none; }
}
</style>
