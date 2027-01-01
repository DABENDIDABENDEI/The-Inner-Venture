<script setup lang="ts">
// 主畫面：三頁左右滑、Dock。寬畫面用的是另一個主畫面（WideHomeScreen）。長按桌面、App 或組件 800 毫秒進入編輯模式，編輯時可以拖動換位置。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import ClockHeader from '../components/ClockHeader.vue'
import HomeGrid from '../components/HomeGrid.vue'
import AppDock from '../components/AppDock.vue'
import PageArrows from '../components/PageArrows.vue'
import PageDots from '../components/PageDots.vue'
import EditBar from '../components/EditBar.vue'
import AddItemSheet from '../components/add/AddItemSheet.vue'
import CustomizeSheet from '../components/customize/CustomizeSheet.vue'
import { CLOCK_LEVELS } from '../layout/fitPlan'
import { MAIN_PAGE_INDEX } from '../layout/homeLayout'
import { isPlaced, tidyPage } from '../layout/cellStore'
import { layout, pruneEmptyPages, removeItem } from '../layout/layoutStore'
import { slide } from '../composables/homeSlide'
import { resolveItems } from '../composables/useHomeItems'
import { usePager } from '../composables/usePager'
import { inSafeCorner } from '../composables/useSafeModeGesture'
import { useLongPress } from '../composables/useLongPress'
import { homeShown } from '../composables/useHomeShown'
import { useHomeMouse } from '../composables/useHomeMouse'
import { useHomeDrag } from '../composables/useHomeDrag'
import { useArrival } from '../composables/useArrival'
import { useFitPages } from '../composables/useFitPages'
import { usePageSpill } from '../composables/usePageSpill'
import { resizing } from '../composables/useWidgetResize'
import { closeCustom, editState, enterEdit, exitEdit, openCustom, selectedKey } from '../customize/editMode'
import { desk, itemStyles, seeThrough } from '../customize/store'
import { usePack } from '../packs/usePack'

const { t } = useI18n()
const { deskPack, paper } = usePack()
const homeEl = ref<HTMLElement | null>(null)
const pagerEl = ref<HTMLElement | null>(null)
const { active, onScroll, goTo } = usePager(pagerEl, MAIN_PAGE_INDEX, 'home')
const pages = computed(() => layout.pages.map((page) => ({ page, items: resolveItems(page.items) })))
const dock = computed(() => resolveItems(layout.dock))
useFitPages(pagerEl, () => [pages.value.map((p) => p.items.map((i) => (i.kind === 'widget' ? `${i.key}@${i.size}` : i.key) + (i.at ? `:${i.at.c},${i.at.r}` : ''))), editState.value, desk.cols, desk.iconSize, desk.labels])
const arrived = useArrival(() => pages.value.flatMap((p) => p.items.flatMap((i) => (i.kind === 'widget' ? [i.widget.component] : []))))
const editing = computed(() => editState.value !== 'home')
const press = useLongPress(() => enterEdit(), 800)
const drag = useHomeDrag(editing, pagerEl, active, goTo)
usePageSpill(homeEl, editing, () => !!drag.draggingKey.value || resizing.value)
// 離開編輯時拿掉自動加出來的空白頁；剛好停在被拿掉的頁上就退回最後一頁。
watch(editing, (on) => {
  if (on) return showToast(t('shell.edit.hint'))
  pruneEmptyPages()
  if (active.value >= layout.pages.length) goTo(layout.pages.length - 1, false)
})
watch(() => !!drag.draggingKey.value, (on) => { if (on) showToast(t('shell.edit.dragHint')) }, { once: true })
function startPress(e: PointerEvent) {
  drag.onPointerdown(e)
  if (editing.value || inSafeCorner(e)) return
  if (e.target instanceof Element && e.target.closest('input,textarea,[role=slider],[data-gesture-lock]')) return
  press.onPointerdown(e)
}
const adding = ref(false)
const here = computed(() => layout.pages.at(active.value))
function tidy(): void {
  if (!here.value) return
  slide(pagerEl.value?.querySelector(`[data-page="${here.value.id}"]`) ?? null, 1, () => tidyPage(here.value!))
  showToast(t('shell.edit.tidied'))
}
watch(homeShown, (on) => { if (!on) adding.value = false })
const mouse = useHomeMouse({
  home: homeEl, pager: pagerEl, active, goTo, count: () => pages.value.length,
  blocked: () => !!drag.draggingKey.value || resizing.value || adding.value || editState.value === 'custom',
  editing: () => editing.value, enterEdit,
})
function onContextmenu(e: MouseEvent) {
  press.onContextmenu(e)
  mouse.onContextmenu(e)
}
const sheetOpen = computed({ get: () => editState.value === 'custom', set: (v: boolean) => { if (!v) closeCustom() } })
const current = computed(() => {
  const k = selectedKey.value
  const found = k ? [...pages.value.flatMap((p) => p.items), ...dock.value].find((i) => i.key === k) : undefined
  if (!found) return null
  return found.kind === 'app' ? { name: itemStyles[found.key]?.name || t(found.label), icon: found.icon } : { name: t(found.feature.name), icon: found.feature.icon }
})
const deskVars = computed(() => ({ '--home-cols': String(desk.cols), '--home-gap': `${desk.gap}px`, '--icon-size': 'var(--requested-icon)', '--requested-icon': `${desk.iconSize}px`, ...seeThrough.value }))
</script>

<template>
  <div
    ref="homeEl" data-screen="home" data-surface="home" :data-look="deskPack" :data-paper="paper" class="home" :class="{ nolabels: !desk.labels, dragging: !!drag.draggingKey.value }" :style="deskVars" :data-see="seeThrough && ''" :data-state="editing ? 'editing' : undefined"
    @pointerdown="startPress" @dragstart.prevent
    @click.capture="press.onClickCapture" @contextmenu="onContextmenu"
  >
    <EditBar v-if="editing" :tidy="!!here && isPlaced(here)" @add="adding = true" @tidy="tidy" @done="exitEdit" />
    <div ref="pagerEl" class="pager" :class="{ arriving: !arrived }" data-swipeable @scroll.passive="onScroll">
      <section v-for="{ page, items } in pages" :key="page.id" class="page" :class="{ tight: page.header === 'small-clock' }" :data-page="page.id">
        <ClockHeader :size="page.header === 'big-clock' ? 'big' : 'small'" />
        <HomeGrid
          :items="items" class="grid" :editing="editing" :selected="selectedKey" :dragging="drag.draggingKey.value"
          @pick="openCustom" @remove="removeItem"
        />
        <div class="probe" aria-hidden="true">
          <template v-if="page.header === 'big-clock'"><ClockHeader v-for="l in CLOCK_LEVELS" :key="l" size="big" :data-fit="l" /></template>
          <i class="square" /><i class="cell" />
        </div>
      </section>
    </div>
    <PageArrows :count="pages.length" :active="active" @pick="goTo($event, false)" />
    <footer class="foot">
      <PageDots :count="pages.length" :active="active" @pick="goTo($event, false)" />
      <AppDock v-if="desk.dock" :items="dock" :editing="editing" :selected="selectedKey" @pick="openCustom" />
    </footer>
    <AddItemSheet v-model:open="adding" :page-id="here?.id ?? 'main'" />
    <CustomizeSheet v-if="selectedKey && current" v-model:open="sheetOpen" :item-key="selectedKey" :name="current.name" :icon="current.icon" />
  </div>
</template>

<style scoped>
@layer components {
  .home { position: relative; height: 100%; display: flex; flex-direction: column; text-shadow: var(--text-shadow); -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .home[data-state='editing'] .page :deep([data-home-key]) { touch-action: none; }
  /* 拖動中：格子裡留一個淡淡的空位，手指上的是影子（見 useHomeDrag）。 */
  .home .pager :deep([data-dragging]) { animation: none; opacity: 0.25; }
  .home > :deep([data-ghost]) {
    position: absolute; z-index: 40; left: 0; top: 0; margin: 0; animation: none; rotate: none; scale: 1.08; pointer-events: none;
    will-change: translate; filter: drop-shadow(0 8px 18px rgb(var(--shadow-rgb) / 0.35));
  }
  /* 影子每一幀都在動，毛玻璃要一直重算背景，很吃效能；拿掉以後看起來幾乎一樣。 */
  .home > :deep([data-ghost]) * { backdrop-filter: none; -webkit-backdrop-filter: none; }
  .home > :deep([data-ghost]) .minus { display: none; }
  .pager { container: desktop-pages / size; margin-top: var(--safe-top); flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .pager::-webkit-scrollbar { display: none; }
  .pager { transition: opacity 0.2s ease; }
  .pager.arriving { opacity: 0; }
  .page {
    min-width: 0; flex: 0 0 100%; scroll-snap-align: start; scroll-snap-stop: always; overflow-y: auto; scrollbar-width: none;
    padding: max(12px, var(--screen-top) + 16px - var(--safe-top)) 20px 12px;
    /* 頁面不是格子，row-gap 對它沒有作用：放在這裡是給 useFitPages 讀「還沒分空位前」的列距。 */
    --gap: 14px; row-gap: var(--gap);
  }
  .page > .grid { row-gap: calc(var(--gap) + var(--row-extra, 0px)); }
  /* 大時鐘三種樣子、半排組件和一格圖示的高度，看不見、不佔位置，只給 useFitPages 和 homeCells 量。 */
  .probe { height: 0; overflow: hidden; visibility: hidden; }
  .page { --square: calc(var(--square-height, 168px) * var(--widget-zoom, 1)); --cell: calc(var(--icon-size) + 25.5px); }
  .nolabels .page { --cell: var(--icon-size); }
  .square { display: block; height: var(--square); }
  .cell { display: block; height: var(--cell); }

  @container phone (min-height: 481px) {
    .grid, .page > header { max-width: 760px; margin-inline: auto; }
    .foot :deep(.dock) { width: min(100%, 520px); align-self: center; }
  }
  .grid { margin-top: 18px; }
  @container desktop-pages (min-height: 625px) {
    .page:not(.tight) { --gap: clamp(14px, 20cqh - 110px, 34px); }
    .page:not(.tight) > .grid { margin-top: clamp(18px, 10cqh - 44px, 28px); }
  }
  .tight > .grid { margin-top: 14px; }
  .foot { flex: none; display: flex; flex-direction: column; gap: 12px; padding: 0 20px calc(max(var(--safe-bottom), 8px) + 14px); }
  .nolabels :deep([data-part='app-label']) { display: none; }
  /* 電腦上比較窄的視窗：一頁置中、不拉寬，兩旁放上下頁箭頭；手機完全不顯示、不佔高度。 */
  @media (hover: hover) and (pointer: fine) {
    @container phone (min-width: 600px) and (min-height: 481px) {
      .grid, .page > header { max-width: 460px; }
      .foot :deep(.dock) { width: min(100%, 460px); }
      .home > :deep(.flip) {
        display: grid; position: absolute; z-index: 30; top: 50%; translate: 0 -50%; width: 44px; height: 44px; border-radius: 22px;
        color: var(--text); background: rgb(var(--ink-rgb) / 0.1); border: 1px solid var(--ghost-border);
        opacity: 0.55; cursor: pointer;
      }
      .home > :deep(.flip.prev) { left: calc((100% - 460px) / 2 - 58px); }
      .home > :deep(.flip.next) { right: calc((100% - 460px) / 2 - 58px); }
      .home > :deep(.flip:hover) { opacity: 1; background: rgb(var(--ink-rgb) / 0.2); }
      .home > :deep(.flip:disabled) { opacity: 0; pointer-events: none; }
      .home.dragging > :deep(.flip) { pointer-events: none; }
    }
  }
  /* 編輯時的滑鼠指標：可以拖的東西是抓手，拖動中整個主畫面都是握拳。 */
  .home[data-state='editing']:not(.dragging) .page :deep([data-home-key]) { cursor: grab; }
  .home[data-state='editing'] .page :deep(.minus) { cursor: pointer; }
  .home.dragging, .home.dragging :deep(*) { cursor: grabbing; }
  /* The pager's content box excludes the safe area, dots and dock. */
  @container phone (max-height: 740px) {
    .foot { gap: 8px; padding-bottom: max(10px, var(--safe-bottom)); }
    .foot :deep(.dock) { height: 62px; }
  }
  @container desktop-pages (max-height: 740px) {
    .page { padding-block: clamp(8px, 12cqh - 34px, 48px) 8px; --widget-pad: 14px 16px; --gap: clamp(8px, 3cqh - 6px, 14px); }
    .page > .grid { margin-top: clamp(8px, 3cqh - 6px, 14px); }
  }
  @container desktop-pages (max-height: 570px) {
    .page {
      --icon-size: min(var(--requested-icon), clamp(44px, 14cqh - 20px, 56px));
      --widget-pad: 11px 14px;
      --square-height: clamp(116px, 38cqh - 44px, 168px);
    }
    .page:not(:where(.tight)) > .grid { margin-top: 10px; }
  }
  @container desktop-pages (max-height: 470px) {
    .page { padding-inline: 14px; --widget-pad: 6px 10px; --gap: 7px; }
    .page > .grid { margin-top: 6px; }
  }
  /* 組件「自動」大小：頁面越矮縮得越多；單獨選了大小的組件不受影響（見 WidgetSlot）。 */
  @container desktop-pages (max-height: 700px) { .page { --widget-zoom: 0.94; } }
  @container desktop-pages (max-height: 600px) { .page { --widget-zoom: 0.88; } }
  @container desktop-pages (max-height: 500px) { .page { --widget-zoom: 0.85; } }
  /* 編輯列蓋在頁面頂端，不推開內容：進出編輯時整頁都不動，只把被蓋到的時鐘淡掉。 */
  .page > header, .page > header :deep([data-part='date-line']) { transition: opacity 0.15s ease; }
  .home[data-state='editing'] .page > header :deep([data-part='date-line']) { opacity: 0; }
  .home[data-state='editing'] :is(.page.tight, .page[data-fit='tighter']) > header, .home[data-state='editing'] .page > header.drawn { opacity: 0; }
  @container desktop-pages (max-height: 520px) { .home[data-state='editing'] .page > header { opacity: 0; } }
  /* 放不下時收緊時鐘（見 useFitPages）。 */
  :is(.page[data-fit] > header, .probe > [data-fit^='tight']) :deep([data-part='clock']) { font-size: 52px; }
  :is(.page[data-fit='tighter'] > header, .probe > [data-fit='tighter']) :deep([data-part='date-line']) { display: none; }
  :is(.page[data-fit='tighter'] > header, .probe > [data-fit='tighter']) :deep([data-part='clock']) { font-size: 44px; }
  /* Keep the dock beside the pages on short landscape phones. */
  @container phone (min-width: 540px) and (max-height: 480px) {
    .home { flex-direction: row; padding-bottom: var(--safe-bottom); }
    .pager { min-width: 0; }
    .page :deep(.big) { padding-right: 56px; }
    .foot { justify-content: center; padding: var(--safe-top) 8px 0 0; }
    .foot :deep(.dock) { height: min(260px, 90%); padding: 4px; flex-direction: column; }
    .page { align-content: safe center; padding: 8px 12px; --home-gap: 8px; --widget-pad: 6px 10px; --spread: 0; }
    .grid { grid-template-columns: repeat(8, minmax(0, 1fr)); }
    .grid :deep(.s-2x2) { grid-row: span 2; }
    .tight > .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tight > .grid :deep(.slot) { grid-area: auto; }
    .tight > .grid :deep(:is([data-feature=music], [data-feature=calendar])) { grid-row: span 2; }
    .tight > .grid :deep([data-feature=games]) { grid-column: 1; }
  }
}
</style>
