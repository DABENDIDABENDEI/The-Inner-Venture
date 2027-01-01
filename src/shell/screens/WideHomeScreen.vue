<script setup lang="ts">
// 寬畫面（電腦、平板）的主畫面：左邊側邊欄放常看的組件，右邊放 App 和其他組件；兩邊都能放任何東西，編輯時互相拖。
// 排版和手機分開存（layoutStore 的 wide）。右邊是 12 欄的格子：一排 6 個 App（窄一點時 4 個），放不下就到下一頁，左右滑動。長按或右鍵進入編輯。
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import AddItemSheet from '../components/add/AddItemSheet.vue'
import AppIcon from '../components/AppIcon.vue'
import CustomizeSheet from '../components/customize/CustomizeSheet.vue'
import EditBar from '../components/EditBar.vue'
import PageArrows from '../components/PageArrows.vue'
import PageDots from '../components/PageDots.vue'
import SideBar from '../components/SideBar.vue'
import WidgetSlot from '../components/WidgetSlot.vue'
import { desk, itemStyles, seeThrough } from '../customize/store'
import { usePack } from '../packs/usePack'
import { flipPages, pruneEmptyPages, removeItem, switchArea, wide } from '../layout/layoutStore'
import { resolveItems } from '../composables/useHomeItems'
import { useHomeDrag } from '../composables/useHomeDrag'
import { homeShown } from '../composables/useHomeShown'
import { useHomeMouse } from '../composables/useHomeMouse'
import { useLongPress } from '../composables/useLongPress'
import { usePager } from '../composables/usePager'
import { usePageSpill } from '../composables/usePageSpill'
import { resizing } from '../composables/useWidgetResize'
import { inSafeCorner } from '../composables/useSafeModeGesture'
import { closeCustom, editState, enterEdit, exitEdit, openCustom, selectedKey } from '../customize/editMode'

const { t } = useI18n()
const { deskPack, paper } = usePack()
const homeEl = ref<HTMLElement | null>(null)
const stageEl = ref<HTMLElement | null>(null)
const pagerEl = ref<HTMLElement | null>(null)
const { active, onScroll, goTo } = usePager(pagerEl, 0, 'wide')
const pages = computed(() => flipPages().map((page) => ({ page, items: resolveItems(page.items) })))
const sideList = computed(() => resolveItems(wide.pages.find((p) => p.id === 'side')?.items ?? []))
const pageId = computed(() => pages.value[active.value]?.page.id ?? 'wide')
const editing = computed(() => editState.value !== 'home')
const adding = ref(false)
watch(homeShown, (on) => { if (!on) adding.value = false })
const press = useLongPress(() => enterEdit(), 800)
const drag = useHomeDrag(editing, stageEl, active, goTo)
const busy = () => !!drag.draggingKey.value || resizing.value
usePageSpill(homeEl, editing, busy)
// 離開編輯時拿掉空白頁；剛好停在被拿掉的頁上就退回最後一頁。
watch(editing, (on) => {
  if (on) return
  pruneEmptyPages()
  if (active.value >= pages.value.length) goTo(pages.value.length - 1, false)
})
const mouse = useHomeMouse({
  home: homeEl, pager: pagerEl, active, goTo, count: () => pages.value.length,
  blocked: () => busy() || adding.value || editState.value === 'custom', editing: () => editing.value, enterEdit,
})
function startPress(e: PointerEvent) {
  drag.onPointerdown(e)
  if (editing.value || inSafeCorner(e)) return
  if (e.target instanceof Element && e.target.closest('input,textarea,[role=slider],[data-gesture-lock]')) return
  press.onPointerdown(e)
}
function onContextmenu(e: MouseEvent) {
  press.onContextmenu(e)
  mouse.onContextmenu(e)
}
const sheetOpen = computed({ get: () => editState.value === 'custom', set: (v: boolean) => { if (!v) closeCustom() } })
const current = computed(() => {
  const it = [...pages.value.flatMap((p) => p.items), ...sideList.value].find((i) => i.key === selectedKey.value)
  if (!it) return null
  if (it.kind === 'widget') return { key: it.key, name: t(it.feature.name), icon: it.feature.icon }
  return { key: it.key, name: itemStyles[it.key]?.name || t(it.label), icon: it.icon }
})
onBeforeUnmount(() => { if (editState.value === 'custom') closeCustom() })
</script>

<template>
  <div
    ref="homeEl" data-screen="home" data-surface="wide" :data-look="deskPack" :data-paper="paper" class="home" :class="{ dragging: !!drag.draggingKey.value }" :data-see="seeThrough && ''" :data-state="editing ? 'editing' : undefined"
    :style="{ '--requested-icon': `${desk.iconSize}px`, ...seeThrough }" @pointerdown="startPress" @dragstart.prevent @click.capture="press.onClickCapture" @contextmenu="onContextmenu"
  >
    <div ref="stageEl" class="stage">
      <SideBar
        class="side" :items="sideList" :editing="editing" :selected="selectedKey" :dragging="drag.draggingKey.value" @pick="openCustom" @remove="removeItem"
      />
      <div class="main" role="main">
        <EditBar v-if="editing" @add="adding = true" @done="exitEdit" />
        <div ref="pagerEl" class="pager" data-swipeable @scroll.passive="onScroll">
          <section v-for="{ page, items } in pages" :key="page.id" class="page" :data-page="page.id" data-drag-scroll>
            <div v-if="items.length" class="board" data-part="home-board" data-board="true">
              <template v-for="i in items" :key="i.key">
                <WidgetSlot
                  v-if="i.kind === 'widget'" :feature="i.feature" :widget="i.widget" :size="i.size" :sizes="i.sizes" :item-key="i.key"
                  :data-dragging="drag.draggingKey.value === i.key || undefined" :editing="editing" :selected="selectedKey === i.key"
                  @pick="openCustom(i.key)" @remove="removeItem(i.key)"
                />
                <AppIcon
                  v-else :label="t(i.label)" :icon="i.icon" :to="i.to" :app-id="i.key" :data-dragging="drag.draggingKey.value === i.key || undefined"
                  :editing="editing" :selected="selectedKey === i.key" @pick="openCustom(i.key)" @remove="removeItem(i.key)"
                />
              </template>
            </div>
            <button v-else type="button" class="empty" @click="adding = true"><Icon name="plus" :size="18" />{{ t('shell.edit.add') }}</button>
          </section>
        </div>
        <PageArrows :count="pages.length" :active="active" @pick="goTo($event, false)" />
        <PageDots v-if="pages.length > 1" class="dots" :count="pages.length" :active="active" @pick="goTo($event, false)" />
      </div>
    </div>
    <AddItemSheet v-model:open="adding" :page-id="pageId" />
    <CustomizeSheet v-if="current" v-model:open="sheetOpen" :item-key="current.key" :name="current.name" :icon="current.icon" @switch-area="switchArea(current.key, pageId)" />
  </div>
</template>

<style scoped>
@layer components {
  .home {
    position: relative; height: 100%; text-shadow: var(--text-shadow); -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
    /* 側邊欄、右邊、畫面邊緣和組件之間都隔同樣的距離。 */
    --space: 24px;
  }
  .stage {
    height: 100%; display: flex; padding: calc(var(--safe-top) + var(--space)) 0 calc(var(--safe-bottom) + var(--space)) var(--space);
  }
  .side { flex: 0 0 clamp(240px, 23%, 280px); }
  .main { position: relative; flex: 1; min-width: 0; margin-block: calc(-1 * var(--space)); }
  .pager { container: desktop-pages / size; height: 100%; display: flex; overflow: auto hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .pager::-webkit-scrollbar, .page::-webkit-scrollbar { display: none; }
  .page {
    --top: var(--space);
    flex: 0 0 100%; min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; overflow: hidden auto; scrollbar-width: none;
    padding: var(--top) var(--space) var(--space); display: grid; align-content: safe center; justify-content: center; grid-template-columns: minmax(0, 1200px);
  }
  .main > .dots { position: absolute; left: 0; right: 0; bottom: 9px; justify-content: center; }
  /* 一列是四分之一高：日曆佔滿四列，一般組件兩列，長條和 App 一列。 */
  .board {
    --row: clamp(84px, (100cqh - var(--top) - 4 * var(--space)) / 4, 150px); --square-height: 100%;
    /* 每個組件同一個內距，要大過圓角收進來的部分，字和按鈕才不會貼著邊。 */
    --widget-pad: 20px 24px;
    --quote-size: 28px;
    --icon-size: min(var(--requested-icon) * var(--icon-scale), var(--row) - 28px); --icon-scale: 1.2; --half: 3;
    /* 每一頁都留四列高，東西少的頁才會和別頁從同樣的高度開始排。 */
    min-height: calc(4 * var(--row) + 3 * var(--space));
    display: grid; gap: var(--space); grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: var(--row); grid-auto-flow: dense;
  }
  .board :deep(.slot), .board :deep(.slot > .body) { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; }
  .board :deep(.s-2x2) { grid-column: span var(--half); grid-row: span 2; }
  .board :deep(.s-4x1) { grid-column: span calc(2 * var(--half)); }
  .board :deep(.s-4x2) { grid-column: span calc(2 * var(--half)); grid-row: span 2; }
  .board :deep(.s-4x4) { grid-column: span calc(2 * var(--half)); grid-row: span 4; }
  .board :deep(.app) { grid-column: span 2; align-self: center; }
  .board :deep(.app .label) { max-width: 100%; }
  @container desktop-pages (max-width: 760px) {
    .board { --half: 6; }
    .board :deep(.app) { grid-column: span 3; }
  }
  @container desktop-pages (min-width: 1200px) {
    .board { --icon-scale: 1.5; }
    .board :deep(.app .label) { font-size: 14px; }
  }
  .empty {
    justify-self: center; height: 44px; padding: 0 20px; border-radius: 22px; display: flex; align-items: center; gap: 8px;
    border: 1px dashed var(--ghost-border); color: inherit; font-size: 13px;
  }
  /* 箭頭放在組件和邊緣之間的空隙，不蓋到東西；觸控螢幕直接滑，不顯示。 */
  @media (hover: hover) and (pointer: fine) {
    .main > :deep(.flip) { display: grid; position: absolute; z-index: 3; top: 50%; translate: 0 -50%; width: 24px; height: 72px; border-radius: 12px; color: var(--text); opacity: 0.55; }
    .main > :deep(.flip.prev) { left: 0; }
    .main > :deep(.flip.next) { right: 0; }
    .main > :deep(.flip:hover) { opacity: 1; background: var(--hairline); }
    .main > :deep(.flip:disabled) { opacity: 0; pointer-events: none; }
  }
  .home[data-state='editing'] .page { --top: 64px; }
  .home[data-state='editing'] .page :deep([data-home-key]) { touch-action: none; cursor: grab; }
  .home[data-state='editing'] .page :deep(.minus) { cursor: pointer; }
  .home.dragging, .home.dragging :deep(*) { cursor: grabbing; }
  .home .page :deep([data-dragging]) { opacity: 0.25; }
  .home > :deep([data-ghost]) {
    position: absolute; z-index: 40; left: 0; top: 0; margin: 0; scale: 1.03; pointer-events: none; will-change: translate;
    display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); --square-height: 100%; filter: drop-shadow(0 8px 18px rgb(var(--shadow-rgb) / 0.35));
  }
  .home > :deep([data-ghost] > .body) { display: grid; }
  .home > :deep([data-ghost][data-part='app-icon']), .home > :deep([data-ghost][data-part='side-app']) { display: flex; }
  .home > :deep([data-ghost]) * { backdrop-filter: none; -webkit-backdrop-filter: none; }
  .home > :deep([data-ghost]) .minus { display: none; }
}
</style>
