<script setup lang="ts">
// 聊天裡的一列：頭像（和頭像框）在外側，氣泡在旁邊。給了 label 時頭像可以點。
import { computed } from 'vue'
import { AvatarBlob } from '@/ui'
import { FRAME_ART, SIZES, type ChatLook, type Side } from '../looks'

export interface Face { seed: number; avatarId?: string }
const props = defineProps<{ side: Side; look: ChatLook; face?: Face; label?: string }>()
const emit = defineEmits<{ face: [] }>()
const frame = computed(() => FRAME_ART[props.look.frame[props.side]])
</script>

<template>
  <div class="row" data-part="chat-row" :data-side="side" :data-bubble="look.bubble[side]">
    <component :is="label ? 'button' : 'span'" :type="label ? 'button' : undefined" class="face" data-part="chat-face" :data-frame="look.frame[side]" :aria-label="label" @click="label && emit('face')">
      <AvatarBlob :seed="face?.seed" :asset-id="face?.avatarId" :size="SIZES[look.size].face" shape="round" />
      <img v-if="frame" :src="frame" alt="" class="frame">
    </component>
    <div class="say"><slot /></div>
  </div>
</template>

<style scoped>
@layer features {
  .row { --gap: 10px; display: flex; align-items: flex-start; gap: var(--gap); }
  .row[data-side='me'] { flex-direction: row-reverse; }
  .face { position: relative; flex: none; width: var(--chat-face); height: var(--chat-face); border-radius: 50%; }
  .face :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  /* 畫布是頭像的 1.5 倍，見 looks/index.ts。 */
  .frame { position: absolute; left: -25%; top: -25%; width: 150%; height: 150%; max-width: none; object-fit: contain; pointer-events: none; }
  /* 對面那一側也留一個頭像的寬度，長的話不會頂到邊。 */
  .say { min-width: 0; flex: 1; padding-inline-end: calc(var(--chat-face) + var(--gap) - 4px); display: flex; flex-direction: column; }
  .row[data-side='me'] .say { padding-inline: calc(var(--chat-face) + var(--gap) - 4px) 0; }
  .say :deep(.wrap) { max-width: min(100%, 38em); min-width: 0; }
  .say :deep([data-part='bubble']) { position: relative; max-width: 100%; min-width: calc(var(--chat-text) * 2.8); min-height: var(--chat-face); padding: calc((var(--chat-face) - var(--chat-text) * 1.45) / 2 - 1px) 0.8em; font-size: var(--chat-text); line-height: 1.45; }
  .say :deep(.meta) { color: var(--text-soft); opacity: 1; }
}
</style>
