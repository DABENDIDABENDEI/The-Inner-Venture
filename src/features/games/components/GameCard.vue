<script setup lang="ts">
// 大廳裡的一個遊戲。沒有 meta 就是還沒開放。
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon, type IconName } from '@/ui'
import type { GameId } from '../types'

defineProps<{ id: GameId; meta?: string; /** 有一局還沒下完 */ live?: boolean; /** 進度 0～1 */ part?: number }>()
const { t } = useI18n()
const ICONS: Record<GameId, IconName> = { gomoku: 'gomoku', xiangqi: 'xiangqi', checkers: 'checkers', jungle: 'paw', guess: 'bulb', draw: 'edit', truth: 'heart', twenty: 'info' }
</script>

<template>
  <GlassCard radius="card" pad="12px 14px" class="card">
    <span class="ic"><Icon :name="ICONS[id]" :size="20" /></span>
    <span class="name">{{ t(`games.list.${id}.name`) }}</span>
    <span class="desc">{{ t(`games.list.${id}.desc`) }}</span>
    <span v-if="meta" class="meta" :data-live="live || undefined">{{ meta }}</span>
    <span v-else class="soon">{{ t('games.soonTag') }}</span>
    <span v-if="part !== undefined" class="bar" aria-hidden="true"><i :style="{ width: `${part * 100}%` }" /></span>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .card { height: 100%; min-height: 132px; display: flex; flex-direction: column; gap: 4px; }
  .ic { width: 36px; height: 36px; margin-bottom: 6px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--icon-bg); box-shadow: var(--icon-shadow); }
  .name { font-size: 15px; letter-spacing: 1px; }
  .desc { font-size: 11.5px; line-height: 1.6; opacity: 0.8; }
  .meta { margin-top: auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; opacity: 0.85; }
  .meta[data-live] { color: var(--accent); opacity: 1; }
  .soon { margin-top: auto; align-self: flex-start; height: 22px; padding: 0 10px; border-radius: 11px; border: 1px dashed var(--ghost-border); font-size: 10.5px; line-height: 20px; }
  .bar { height: 3px; border-radius: 2px; background: var(--track); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--text); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.8); }
}
</style>
