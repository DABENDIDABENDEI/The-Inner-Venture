<script setup lang="ts">
// 一筆東西的小圖：紅包、轉帳圖案或禮盒，照包裝換。
import type { DealKind, Wrap } from '../../types'
import GiftBox from './GiftBox.vue'
import MoneyArt from './MoneyArt.vue'
import PouchArt from './PouchArt.vue'

withDefaults(defineProps<{ kind: DealKind; wrap: Wrap; size?: number; open?: boolean }>(), { size: 84 })
const ART = { red: PouchArt, transfer: MoneyArt, gift: GiftBox }
</script>

<template><component :is="ART[kind]" class="art" :wrap="wrap" v-bind="kind === 'red' ? { open } : {}" :style="{ width: `${size}px`, height: `${size}px` }" :data-art="kind" /></template>

<style scoped>
@layer features { .art { flex: none; } }
</style>
