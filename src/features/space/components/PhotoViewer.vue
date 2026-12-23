<script setup lang="ts">
// 放大看圖：左右換下一張，點外面關掉。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon, OverlayLayer, useEscape } from '@/ui'
import SpacePhoto from './SpacePhoto.vue'

const at = defineModel<number>({ required: true })
const props = defineProps<{ items: { assetId?: string; caption?: string; tone?: number }[] }>()
const { t } = useI18n()
const open = computed({ get: () => at.value >= 0, set: (v) => { if (!v) at.value = -1 } })
useEscape(open)
const step = (n: number): void => { at.value = (at.value + n + props.items.length) % props.items.length }
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" role="dialog" aria-modal="true" :aria-label="t('space.viewPhoto', { n: at + 1 })" @click.self="open = false">
      <div class="frame" :class="{ scene: !items[at].assetId }"><SpacePhoto v-bind="items[at]" /></div>
      <div class="bar">
        <GlassButton v-if="items.length > 1" variant="round" :aria-label="t('space.prevPhoto')" @click="step(-1)"><Icon name="back" /></GlassButton>
        <GlassButton variant="round" :aria-label="t('common.close')" @click="open = false"><Icon name="close" /></GlassButton>
        <GlassButton v-if="items.length > 1" variant="round" :aria-label="t('space.nextPhoto')" @click="step(1)"><Icon name="forward" /></GlassButton>
      </div>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer features {
  .scrim { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: calc(var(--safe-top) + 16px) 16px calc(var(--safe-bottom) + 16px); background: rgb(var(--well-rgb) / 0.82); }
  .frame { width: min(100%, 640px); flex: 0 1 min(72%, 640px); min-height: 0; }
  .frame :deep([data-part='photo']) { background-size: contain; background-repeat: no-repeat; }
  .frame.scene { flex: none; max-width: 440px; --row-bg: var(--read-bg); }
  .frame.scene :deep(.pic) { flex: none; aspect-ratio: 5 / 3; }
  .frame.scene :deep(.cap) { padding: 16px 18px 20px; color: var(--text); font-size: 16px; }
  .bar { flex: none; display: flex; gap: 14px; }
}
</style>
