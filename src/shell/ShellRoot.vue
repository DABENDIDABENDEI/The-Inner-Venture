<script setup lang="ts">
import PhoneFrame from './components/PhoneFrame.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import { ToastHost } from '@/ui'
import { fillWindow } from './composables/useAppearance'
</script>

<template>
  <PhoneFrame :fill="fillWindow">
    <WallpaperLayer />
    <div class="view">
      <RouterView />
    </div>
    <ToastHost />
  </PhoneFrame>
</template>

<style scoped>
@layer components {
  .view { position: relative; z-index: 1; height: 100%; }
}
</style>
