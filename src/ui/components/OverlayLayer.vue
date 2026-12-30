<script setup lang="ts">
import { ref, watch } from 'vue'

// Escape transformed/scrolling ancestors while staying inside the desktop phone.
const host = document.querySelector('[data-part="phone"]')
const layer = ref<HTMLElement>()
watch(layer, (node, _, cleanup) => {
  if (!node || !host) return
  const previous = document.activeElement
  const siblings = Array.from(host.children).filter((el): el is HTMLElement =>
    el instanceof HTMLElement && el !== node && !el.inert && !el.matches('[data-part=toast-host], [data-part=call-host]'))
  for (const el of siblings) el.inert = true
  node.focus({ preventScroll: true })
  cleanup(() => {
    for (const el of siblings) el.inert = false
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
  })
}, { flush: 'post' })
</script>

<template>
  <Teleport :to="host || 'body'" :disabled="!host">
    <div ref="layer" class="overlay-layer" tabindex="-1"><slot /></div>
  </Teleport>
</template>

<style scoped>
@layer components {
  .overlay-layer {
    position: absolute; inset: 0; z-index: 50; outline: none; overscroll-behavior: contain; zoom: var(--ui-zoom, 1);
    animation: reveal 180ms ease-out;
  }
  .overlay-layer :deep([data-part=sheet]), .overlay-layer :deep([data-part=customize-sheet]) {
    animation: rise 220ms cubic-bezier(.2, .8, .2, 1);
  }
  @keyframes reveal { from { opacity: 0; } }
  @keyframes rise { from { translate: 0 40px; } }
}
</style>
