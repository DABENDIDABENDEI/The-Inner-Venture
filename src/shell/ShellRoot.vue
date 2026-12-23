<script setup lang="ts">
import PhoneFrame from './components/PhoneFrame.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import LockScreen from './components/LockScreen.vue'
import PackFilters from './packs/PackFilters.vue'
import { appPack } from './customize/store'
import { locked } from './composables/useLock'
import { ToastHost, showToast } from '@/ui'
import { useI18n } from '@/core/i18n'
import { useSafeModeGesture } from './composables/useSafeModeGesture'
import { useViewport } from './composables/useViewport'
import { useSwipeBack } from './composables/useSwipeBack'
import { useOverscrollGuard } from './composables/useOverscrollGuard'

useViewport()
useSwipeBack()
useOverscrollGuard()
const { t } = useI18n()
useSafeModeGesture((on) => showToast(t(on ? 'shell.studio.safeOn' : 'shell.studio.safeOff')))
</script>

<template>
  <PhoneFrame :data-look="appPack === 'glass' ? undefined : appPack">
    <PackFilters />
    <WallpaperLayer />
    <div class="view" :inert="locked || undefined">
      <RouterView />
    </div>
    <LockScreen v-if="locked" />
    <ToastHost />
  </PhoneFrame>
</template>

<style scoped>
@layer components {
  .view > :deep([data-screen]:not([data-screen^="settings"], [data-screen="home"])) {
    max-width: 960px; margin-inline: auto;
  }
  @container phone (min-width: 1000px) {
    .view > :deep([data-screen]:not([data-screen^="settings"], [data-screen="home"])) { max-width: 1120px; }
  }
  .view { position: relative; z-index: 1; height: 100%; zoom: var(--ui-zoom, 1); }
}
</style>
