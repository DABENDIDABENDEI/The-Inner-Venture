<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PhoneFrame from './components/PhoneFrame.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import LockScreen from './components/LockScreen.vue'
import HomeHost from './screens/HomeHost.vue'
import PackFilters from './packs/PackFilters.vue'
import { packAt } from './customize/store'
import { locked } from './composables/useLock'
import { CallHost, ToastHost, showToast } from '@/ui'
import { useI18n } from '@/core/i18n'
import { homeShown } from './composables/useHomeShown'
import { useSafeModeGesture } from './composables/useSafeModeGesture'
import { useViewport } from './composables/useViewport'
import { useSwipeBack } from './composables/useSwipeBack'
import { useOverscrollGuard } from './composables/useOverscrollGuard'
import { usePageColor } from './composables/usePageColor'
import { usePlace } from './composables/usePlace'
import { useWarmScreens } from './composables/useWarmScreens'

useViewport()
useSwipeBack()
useOverscrollGuard()
const { t } = useI18n()
const frame = ref<InstanceType<typeof PhoneFrame>>()
const place = usePlace()
const pack = computed(() => packAt(place.value))
usePageColor(computed(() => frame.value?.$el as HTMLElement | undefined), pack)
const route = useRoute()
/** 去過主畫面以後就一直留著它。 */
const homeReady = ref(false)
watch(() => route.name === 'home', (on) => {
  homeShown.value = on
  if (on) homeReady.value = true
}, { immediate: true })
useWarmScreens(homeReady)
useSafeModeGesture((on) => showToast(t(on ? 'shell.studio.safeOn' : 'shell.studio.safeOff')))
</script>

<template>
  <PhoneFrame ref="frame" :data-look="pack === 'glass' ? undefined : pack">
    <PackFilters />
    <WallpaperLayer :place="place" />
    <div class="view" :inert="locked || undefined">
      <RouterView />
      <HomeHost v-if="homeReady" />
    </div>
    <LockScreen v-if="locked" />
    <CallHost />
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
