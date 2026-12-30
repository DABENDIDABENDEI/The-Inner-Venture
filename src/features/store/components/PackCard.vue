<script setup lang="ts">
// 美化包：三個顏色點預覽、名字、一句話、狀態。
import { useI18n } from '@/core/i18n'
import { GlassCard } from '@/ui'
import type { ThemePack } from '../types'

defineProps<{ pack: ThemePack }>()
const { t } = useI18n()
</script>

<template>
  <GlassCard radius="card" pad="0" class="pack" :data-state="pack.state">
    <div class="preview" :style="{ background: `linear-gradient(135deg, ${pack.swatches.join(', ')})` }">
      <span class="dots"><i v-for="c in pack.swatches" :key="c" :style="{ background: c }" /></span>
    </div>
    <div class="body">
      <span class="name serif">{{ t(`store.packs.${pack.id}.name`) }}</span>
      <span class="line">{{ t(`store.packs.${pack.id}.line`) }}</span>
      <span class="state">{{ t(`store.packState.${pack.state}`) }}</span>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .pack { overflow: hidden; display: flex; flex-direction: column; }
  .preview { height: 92px; position: relative; opacity: 0.85; }
  .dots { position: absolute; left: 12px; bottom: 10px; display: flex; gap: 5px; }
  .dots i { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid rgb(var(--ink-rgb) / 0.85); }
  .body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 4px; }
  .name { font-size: 18px; letter-spacing: 2px; }
  .line { font-size: 11.5px; opacity: 0.8; line-height: 1.5; }
  .state { align-self: flex-start; margin-top: 4px; height: 22px; padding: 0 10px; border-radius: 11px; font-size: 10.5px; line-height: 22px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .pack[data-state='using'] { --glass-border: var(--accent); }
  .pack[data-state='using'] .state { background: var(--accent-soft); border-color: transparent; }
  .pack[data-state='soon'] .preview { filter: saturate(0.7); }
}
</style>
