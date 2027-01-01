<script setup lang="ts">
// 下棋的一方（對手或你）：多了棋是什麼顏色，和吃掉的棋。
import { useI18n } from '@/core/i18n'
import type { BoardId, Side } from '../logic/boards'
import RivalBar from './RivalBar.vue'
import SideDot from './SideDot.vue'
import TakenPieces from './TakenPieces.vue'

defineProps<{ game: BoardId; name: string; seed: number; assetId?: string; note: string; busy: boolean; side: Side; taken: number[]; part?: string; turn?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <RivalBar :name="name" :seed="seed" :asset-id="assetId" :note="note" :busy="busy" :part="part" :turn="turn">
    <template #mark><SideDot :game="game" :side="side" /></template>
    <TakenPieces :game="game" :pieces="taken" :label="t('games.board.took', { name })" />
  </RivalBar>
</template>
