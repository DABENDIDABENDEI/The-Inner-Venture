<script setup lang="ts">
// 一段對話的頭像。群聊沒有自己的圖時，把前幾位成員的頭像擺在一起。
import { computed } from 'vue'
import { AvatarBlob } from '@/ui'

export interface Face { seed: number; avatarId?: string; members?: { id: string; seed: number; avatarId?: string }[] }
const props = defineProps<{ face?: Face; size: number }>()
/** 每種人數各自的大小和位置（佔整個頭像的比例）。 */
const SPOTS: Record<number, { d: number; at: [number, number][] }> = {
  2: { d: 0.62, at: [[0, 0.02], [0.38, 0.36]] },
  3: { d: 0.54, at: [[0.23, 0], [0, 0.44], [0.46, 0.44]] },
  4: { d: 0.5, at: [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]] },
  5: { d: 0.42, at: [[0.29, 0], [0.58, 0.21], [0.47, 0.56], [0.11, 0.56], [0, 0.21]] },
}
const many = computed(() => (!props.face?.avatarId && (props.face?.members?.length ?? 0) > 1 ? props.face!.members!.slice(0, 5) : []))
const spots = computed(() => SPOTS[many.value.length])
/** 只有一位成員時，就用他的頭像。 */
const one = computed(() => (!props.face?.avatarId && props.face?.members?.[0]) || props.face)
</script>

<template>
  <span v-if="many.length" class="many" data-part="group-face" aria-hidden="true" :style="{ width: `${size}px`, height: `${size}px` }">
    <AvatarBlob
      v-for="(m, i) in many" :key="m.id" :seed="m.seed" :asset-id="m.avatarId" :size="Math.round(size * spots.d)" shape="round"
      :style="{ left: `${spots.at[i][0] * 100}%`, top: `${spots.at[i][1] * 100}%` }"
    />
  </span>
  <AvatarBlob v-else :seed="one?.seed" :asset-id="one?.avatarId" :size="size" shape="round" />
</template>

<style scoped>
@layer features {
  .many { position: relative; display: block; flex: none; }
  .many > :deep([data-part='avatar']), .many > [data-part='avatar'] { position: absolute; border: 0; box-shadow: 0 0 0 1.5px var(--glass-solid); }
}
</style>
