<script setup lang="ts">
// 下棋的對手：多了他的棋是什麼顏色，和他吃掉的棋。
import { useI18n } from '@/core/i18n'
import type { BoardId, Side } from '../logic/boards'
import RivalBar from './RivalBar.vue'
import SideDot from './SideDot.vue'
import TakenPieces from './TakenPieces.vue'

defineProps<{ game: BoardId; name: string; seed: number; assetId?: string; note: string; busy: boolean; side: Side; taken: number[] }>()
const { t } = useI18n()
</script>

<template>
  <RivalBar :name="name" :seed="seed" :asset-id="assetId" :note="note" :busy="busy">
    <template #mark><SideDot :game="game" :side="side" /></template>
    <TakenPieces :game="game" :pieces="taken" :label="t('games.board.took', { name })" />
  </RivalBar>
</template>
