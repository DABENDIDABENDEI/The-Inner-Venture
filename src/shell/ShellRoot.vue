<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PhoneFrame from './components/PhoneFrame.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import LockScreen from './components/LockScreen.vue'
import RouteBar from './components/RouteBar.vue'
import HomeHost from './screens/HomeHost.vue'
import PackFilters from './packs/PackFilters.vue'
import { packAt, photoAt, showsPhoto } from './customize/store'
import { locked } from './composables/useLock'
import { CallHost, ToastHost, callCard, showToast } from '@/ui'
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
/** 這裡後面是桌布照片；畫面可以少畫一點自己的背景。 */
const photo = computed(() => (showsPhoto(place.value) && photoAt(place.value) ? true : undefined))
usePageColor(computed(() => frame.value?.$el as HTMLElement | undefined), pack)
const route = useRoute()
const router = useRouter()
/** 鎖著也能接電話：只露出通話畫面，講完或離開那一頁就再鎖上。 */
const onCall = computed(() => { const card = callCard.value; return !!card && !card.ringing && router.resolve(card.to).fullPath === route.fullPath })
const covered = computed(() => locked.value && !onCall.value)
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
  <PhoneFrame ref="frame" :data-look="pack === 'glass' ? undefined : pack" :data-photo="photo">
    <PackFilters />
    <WallpaperLayer :place="place" />
    <div class="view" :inert="covered || undefined">
      <RouterView />
      <HomeHost v-if="homeReady" />
    </div>
    <RouteBar v-if="!covered" />
    <LockScreen v-if="covered" />
    <CallHost />
    <ToastHost v-if="!covered" />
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
