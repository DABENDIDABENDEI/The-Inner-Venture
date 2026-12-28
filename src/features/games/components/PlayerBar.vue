<script setup lang="ts">
// 對手：頭像、名字、現在的狀態，和他吃掉的棋。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { BoardId, Side } from '../logic/boards'
import SideDot from './SideDot.vue'
import TakenPieces from './TakenPieces.vue'

defineProps<{ game: BoardId; name: string; seed: number; assetId?: string; note: string; busy: boolean; side: Side; taken: number[] }>()
const { t } = useI18n()
</script>

<template>
  <div class="rival" data-part="rival">
    <AvatarBlob :seed="seed" :asset-id="assetId" :size="40" shape="round" />
    <div class="who">
      <span class="line"><span class="name">{{ name }}</span><SideDot :game="game" :side="side" /></span>
      <span class="note" role="status" :data-busy="busy || undefined">{{ note }}</span>
    </div>
    <TakenPieces :game="game" :pieces="taken" :label="t('games.board.took', { name })" />
  </div>
</template>

<style scoped>
@layer features {
  .rival { display: flex; align-items: center; gap: 10px; min-height: 44px; }
  .who { flex: 1 0 auto; min-width: 0; max-width: 50%; display: flex; flex-direction: column; gap: 1px; }
  .line { display: flex; align-items: center; gap: 7px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
  .note { font-size: 12px; color: var(--text-soft); }
}
</style>
