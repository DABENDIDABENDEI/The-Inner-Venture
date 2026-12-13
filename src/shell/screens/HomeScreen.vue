<script setup lang="ts">
import { ref } from 'vue'
import ClockHeader from '../components/ClockHeader.vue'
import HomeGrid from '../components/HomeGrid.vue'
import AppDock from '../components/AppDock.vue'
import PageDots from '../components/PageDots.vue'
import { DEFAULT_PAGES, DEFAULT_DOCK, MAIN_PAGE_INDEX } from '../layout/homeLayout'
import { useHomeItems } from '../composables/useHomeItems'
import { usePager } from '../composables/usePager'

const pagerEl = ref<HTMLElement | null>(null)
const { active, onScroll } = usePager(pagerEl, MAIN_PAGE_INDEX)
const pages = DEFAULT_PAGES.map((page) => ({ page, items: useHomeItems(() => page.items) }))
const dock = useHomeItems(() => DEFAULT_DOCK)
</script>

<template>
  <div data-screen="home" class="home">
    <div ref="pagerEl" class="pager" @scroll.passive="onScroll">
      <section v-for="{ page, items } in pages" :key="page.id" class="page" :data-page="page.id">
        <ClockHeader :size="page.header === 'big-clock' ? 'big' : 'small'" />
        <HomeGrid :items="items.value" class="grid" :class="{ tight: page.header === 'small-clock' }" />
      </section>
    </div>
    <footer class="foot">
      <PageDots :count="pages.length" :active="active" />
      <AppDock :items="dock" />
    </footer>
  </div>
</template>

<style scoped>
@layer components {
  .home { height: 100%; display: flex; flex-direction: column; text-shadow: var(--text-shadow); }
  .pager { flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .pager::-webkit-scrollbar { display: none; }
  .page {
    flex: 0 0 100%; scroll-snap-align: start; overflow-y: auto; scrollbar-width: none;
    padding: calc(max(var(--safe-top), 44px) + 12px) 20px 12px;
  }
  .grid { margin-top: 18px; }
  .grid.tight { margin-top: 14px; }
  .foot { flex: none; display: flex; flex-direction: column; gap: 12px; padding: 0 20px calc(max(var(--safe-bottom), 8px) + 14px); }
}
</style>
