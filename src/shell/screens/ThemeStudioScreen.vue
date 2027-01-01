<script setup lang="ts">
// 美化：五個分頁（主題、桌布、圖示、排版、進階 CSS），左右滑或點分頁切換。改了立刻生效，沒有儲存。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, FolderBox, type FolderTab, type IconName } from '@/ui'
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
const items = computed<FolderTab[]>(() => TABS.map(({ v, icon }) => ({ id: v, icon, label: t(`shell.studio.tabs.${v}`) })))
const tab = computed({ get: () => TABS[active.value].v, set: (v) => goTo(TABS.findIndex((x) => x.v === v)) })
</script>

<template>
  <AppScreen screen="theme-studio" :title="t('shell.studio.title')" help="shell.studio.help" :scroll="false" back-to="/">
    <FolderBox v-model="tab" class="folder" :items="items" :label="t('shell.studio.tabsLabel')" fill side>
      <div ref="track" class="track" data-swipeable @scroll.passive="onScroll">
        <section v-for="(P, i) in PANELS" :key="TABS[i].v" class="panel" role="tabpanel" :aria-label="t(`shell.studio.tabs.${TABS[i].v}`)">
          <component :is="P" />
        </section>
      </div>
    </FolderBox>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .folder { --folder-side: 200px; height: 100%; padding-top: 10px; }
  .track { flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .track::-webkit-scrollbar { display: none; }
  @container phone (max-height: 520px) { .folder { padding-top: 0; } }
  .panel > :deep(*) { flex-shrink: 0; }
  .panel { min-width: 0; flex: 0 0 100%; scroll-snap-align: start; overflow-y: auto; scrollbar-width: none; padding: 16px 18px 24px; display: flex; flex-direction: column; gap: 14px; }
  @container phone (min-width: 1000px) {
    .panel { padding: 22px 28px 28px; gap: 18px; }
  }
}
</style>
