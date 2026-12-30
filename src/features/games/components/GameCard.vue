<script setup lang="ts">
// 大廳裡的一個遊戲。
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon, type IconName } from '@/ui'
import type { GameId } from '../types'

defineProps<{ id: GameId; meta: string; /** 有一局還沒結束 */ live?: boolean }>()
const { t } = useI18n()
const ICONS: Record<GameId, IconName> = { gomoku: 'gomoku', xiangqi: 'xiangqi', checkers: 'checkers', jungle: 'paw', guess: 'bulb', draw: 'edit', truth: 'heart', twenty: 'question' }
</script>

<template>
  <GlassCard radius="card" pad="12px 14px" class="card">
    <span class="ic"><Icon :name="ICONS[id]" :size="20" /></span>
    <span class="name">{{ t(`games.list.${id}.name`) }}</span>
    <span class="desc">{{ t(`games.list.${id}.desc`) }}</span>
    <span class="meta" :data-live="live || undefined">{{ meta }}</span>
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
}
</style>
