<script setup lang="ts">
// 拆紅包、拆禮物、收款的全螢幕底：壓暗後面，中間放東西，放不下就捲動，右上角關閉。
import { OverlayLayer, Icon, useEscape } from '@/ui'
import { useI18n } from '@/core/i18n'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ label: string }>()
const { t } = useI18n()
useEscape(open)
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scene" role="dialog" aria-modal="true" :aria-label="label" data-part="scene">
      <button type="button" class="close" :aria-label="t('common.close')" @click="open = false"><Icon name="close" :size="22" /></button>
      <div class="body" @click.self="open = false"><slot /></div>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer features {
  .scene { position: fixed; inset: 0; container: scene / size; z-index: 60; overflow: hidden; background: var(--scene-shade); color: var(--scene-ink); text-shadow: none; backdrop-filter: blur(14px) saturate(120%); }
  .body { position: relative; height: 100%; display: grid; place-items: center; padding: calc(var(--safe-top) + clamp(24px, 7cqh, 56px)) 20px calc(var(--safe-bottom) + clamp(18px, 4cqh, 28px)); overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: none; }
  .close { position: absolute; z-index: 3; top: calc(var(--safe-top) + 12px); right: 12px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: inherit; background: rgb(var(--purse-shine-rgb) / 0.14); }
  @media (prefers-reduced-motion: no-preference) { .scene { animation: dim 220ms ease-out; } @keyframes dim { from { opacity: 0; } } }
}
</style>
