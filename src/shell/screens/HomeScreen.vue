<script setup lang="ts">
// 主畫面：三頁左右滑、Dock。長按桌面、App 或組件 800 毫秒進入編輯模式。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import ClockHeader from '../components/ClockHeader.vue'
import HomeGrid from '../components/HomeGrid.vue'
import AppDock from '../components/AppDock.vue'
import PageDots from '../components/PageDots.vue'
import EditBar from '../components/EditBar.vue'
import AddItemSheet from '../components/AddItemSheet.vue'
import CustomizeSheet from '../components/customize/CustomizeSheet.vue'
import { MAIN_PAGE_INDEX } from '../layout/homeLayout'
import { layout, removeItem } from '../layout/layoutStore'
import { resolveItems } from '../composables/useHomeItems'
import { usePager } from '../composables/usePager'
import { inSafeCorner } from '../composables/useSafeModeGesture'
import { useLongPress } from '../composables/useLongPress'
import { closeCustom, editState, enterEdit, exitEdit, openCustom, selectedKey } from '../customize/editMode'
import { desk } from '../customize/store'

const { t } = useI18n()
const pagerEl = ref<HTMLElement | null>(null)
const { active, onScroll } = usePager(pagerEl, MAIN_PAGE_INDEX)
const pages = computed(() => layout.pages.map((page) => ({ page, items: resolveItems(page.items) })))
const dock = computed(() => resolveItems(layout.dock))
const editing = computed(() => editState.value !== 'home')
const press = useLongPress(() => enterEdit(), 800)
function startPress(e: PointerEvent) {
  if (editing.value || inSafeCorner(e)) return
  if (e.target instanceof Element && e.target.closest('input,textarea,[role=slider],[data-gesture-lock]')) return
  press.onPointerdown(e)
}
const adding = ref(false)
const sheetOpen = computed({ get: () => editState.value === 'custom', set: (v: boolean) => { if (!v) closeCustom() } })
const current = computed(() => {
  const k = selectedKey.value
  const found = k ? [...pages.value.flatMap((p) => p.items), ...dock.value].find((i) => i.key === k) : undefined
  if (!found) return null
  return found.kind === 'app' ? { name: t(found.label), icon: found.icon } : { name: t(found.feature.name), icon: found.feature.icon }
})
const deskVars = computed(() => ({ '--home-cols': String(desk.cols), '--home-gap': `${desk.gap}px`, '--icon-size': `${desk.iconSize}px` }))
</script>

<template>
  <div
    data-screen="home" class="home" :class="{ nolabels: !desk.labels }" :style="deskVars" :data-state="editing ? 'editing' : undefined"
    @pointerdown="startPress"
    @click.capture="press.onClickCapture" @contextmenu="press.onContextmenu"
  >
    <EditBar v-if="editing" @add="adding = true" @done="exitEdit" />
    <div ref="pagerEl" class="pager" data-swipeable @scroll.passive="onScroll">
      <section v-for="{ page, items } in pages" :key="page.id" class="page" :data-page="page.id">
        <ClockHeader :size="page.header === 'big-clock' ? 'big' : 'small'" />
        <HomeGrid
          :items="items" class="grid" :class="{ tight: page.header === 'small-clock' }" :editing="editing" :selected="selectedKey"
          @pick="openCustom" @remove="removeItem"
        />
      </section>
    </div>
    <footer class="foot">
      <div v-if="editState === 'edit'" class="hint">{{ t('shell.edit.hint') }}</div>
      <PageDots :count="pages.length" :active="active" />
      <AppDock v-if="desk.dock" :items="dock" />
    </footer>
    <AddItemSheet v-model:open="adding" :page-id="layout.pages[active]?.id ?? 'main'" />
    <CustomizeSheet v-if="selectedKey && current" v-model:open="sheetOpen" :item-key="selectedKey" :name="current.name" :icon="current.icon" />
  </div>
</template>

<style scoped>
@layer components {
  .home { position: relative; height: 100%; display: flex; flex-direction: column; text-shadow: var(--text-shadow); -webkit-touch-callout: none; }
  .home[data-state='editing'] { user-select: none; }
  .pager { flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .pager::-webkit-scrollbar { display: none; }
  .page {
    min-width: 0; flex: 0 0 100%; scroll-snap-align: start; overflow-y: auto; scrollbar-width: none;
    padding: calc(max(var(--safe-top), 44px) + 12px) 20px 12px;
  }
  @container phone (max-height: 460px) {
    .page { padding-top: calc(12px + var(--safe-top)); }
    .foot { gap: 4px; padding-bottom: calc(6px + var(--safe-bottom)); }
  }
  .grid { margin-top: 18px; }
  .grid.tight { margin-top: 14px; }
  .foot { flex: none; display: flex; flex-direction: column; gap: 12px; padding: 0 20px calc(max(var(--safe-bottom), 8px) + 14px); }
  .hint { align-self: center; height: 32px; padding: 0 16px; border-radius: 16px; background: rgba(232, 241, 242, 0.14); border: 1px solid var(--ghost-border); font-size: 11.5px; line-height: 30px; }
  .nolabels :deep([data-part='app-label']) { display: none; }
}
</style>
