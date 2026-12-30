<script setup lang="ts">
// 打開一筆：紅包和禮物有自己的場景，轉帳和請人付款是一張單子。聊天、錢包、桌面都用這個。
import { computed } from 'vue'
import { useDeal } from '../composables/useWallet'
import GiftScene from './GiftScene.vue'
import RedScene from './RedScene.vue'
import SlipScene from './SlipScene.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ id: string; inChat?: boolean }>()
const { deal, now, faceOf } = useDeal(() => props.id)
const scene = computed(() => {
  const d = deal.value
  if (!d) return
  if (d.item) return d.ask && d.state !== 'done' ? SlipScene : GiftScene
  return d.kind === 'red' ? RedScene : SlipScene
})
</script>

<template>
  <component :is="scene" v-if="scene && deal" v-model:open="open" :deal="deal" :now="now" :face-of="faceOf" :in-chat="inChat" />
</template>
