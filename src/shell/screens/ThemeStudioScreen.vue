<script setup lang="ts">
// 美化：五個分頁（主題、桌布、圖示、排版、進階 CSS），左右滑或點分頁切換。改了立刻生效，沒有儲存。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, Icon, type IconName } from '@/ui'
import WallpaperPanel from '../components/studio/WallpaperPanel.vue'
import ThemesPanel from '../components/studio/ThemesPanel.vue'
import StylePanel from '../components/studio/StylePanel.vue'
import LayoutPanel from '../components/studio/LayoutPanel.vue'
import CssPanel from '../components/studio/CssPanel.vue'
import { usePager } from '../composables/usePager'

const { t } = useI18n()
const TABS: { v: string; icon: IconName }[] = [
  { v: 'theme', icon: 'palette' }, { v: 'wall', icon: 'image' }, { v: 'style', icon: 'sparkle' }, { v: 'layout', icon: 'puzzle' }, { v: 'css', icon: 'code' },
]
const PANELS = [ThemesPanel, WallpaperPanel, StylePanel, LayoutPanel, CssPanel]
const track = ref<HTMLElement | null>(null)
const { active, onScroll, goTo } = usePager(track, 0)
const radius = computed(() => (active.value === 0 ? '0 26px 26px 26px' : active.value === TABS.length - 1 ? '26px 0 26px 26px' : '26px'))
</script>

<template>
  <AppScreen screen="theme-studio" :title="t('shell.studio.title')" help="shell.studio.help" :scroll="false" back-to="/">
    <div class="col">
      <div role="tablist" class="tabs" :aria-label="t('shell.studio.tabsLabel')" data-part="tabs">
        <button
          v-for="(tab, i) in TABS" :key="tab.v" type="button" role="tab" class="tab" :aria-selected="active === i"
          :data-state="active === i ? 'on' : 'off'" @click="goTo(i)"
        >
          <Icon :name="tab.icon" :size="15" /><span>{{ t(`shell.studio.tabs.${tab.v}`) }}</span>
        </button>
      </div>
      <div ref="track" class="track" data-swipeable :style="{ '--track-radius': radius }" @scroll.passive="onScroll">
        <section v-for="(P, i) in PANELS" :key="TABS[i].v" class="panel" role="tabpanel" :aria-label="t(`shell.studio.tabs.${TABS[i].v}`)">
          <component :is="P" />
        </section>
      </div>
    </div>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .col { height: 100%; display: flex; flex-direction: column; }
  .tabs { margin-top: 10px; height: 44px; flex: none; position: relative; z-index: 2; display: grid; grid-template-columns: repeat(5, minmax(min-content, 1fr)); align-items: end; gap: 6px; }
  .tab {
    height: 34px; margin-bottom: 6px; border-radius: 17px; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 11.5px; color: inherit; white-space: nowrap;
    border: 1px solid var(--ghost-border); background: var(--round-btn-bg); opacity: 0.85;
  }
  .tab[data-state='on'] { height: 44px; margin-bottom: -1px; border-radius: 18px 18px 0 0; border-color: var(--glass-border); border-bottom: 0; background: var(--panel-bg); box-shadow: var(--soft-glow, 0 -6px 14px var(--hairline)); font-size: 12.5px; font-weight: var(--weight-regular); opacity: 1; }
  .track {
    flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none;
    border: 1px solid var(--glass-border); border-radius: var(--track-radius); background: var(--panel-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline));
  }
  .track::-webkit-scrollbar { display: none; }
  @container phone (max-height: 520px) { .tabs { margin-top: 0; } }
  @container phone (max-width: 359px) { .tab :deep(svg) { display: none; } }
  @container phone (max-width: 400px) { .tab:lang(en) :deep(svg) { display: none; } }
  .panel > :deep(*) { flex-shrink: 0; }
  .panel { min-width: 0; flex: 0 0 100%; scroll-snap-align: start; overflow-y: auto; scrollbar-width: none; padding: 16px 18px 24px; display: flex; flex-direction: column; gap: 14px; }
  /* 電腦：左邊是直排分頁，右邊整塊都是設定。 */
  @container phone (min-width: 1000px) {
    .col { display: grid; grid-template: minmax(0, 1fr) / 200px minmax(0, 1fr); gap: 24px; }
    .tabs { margin: 0; height: auto; align-content: start; grid-template-columns: 1fr; gap: 6px; overflow-y: auto; scrollbar-width: none; }
    .tab, .tab[data-state='on'] { height: 42px; margin: 0; padding: 0 16px; justify-content: flex-start; gap: 10px; border: 1px solid transparent; border-radius: 16px; background: none; box-shadow: none; font-size: 13.5px; }
    .tab[data-state='on'] { border-color: var(--glass-border); background: var(--panel-bg); }
    .track { border-radius: 26px; }
    .panel { padding: 22px 28px 28px; gap: 18px; }
  }
}
</style>
