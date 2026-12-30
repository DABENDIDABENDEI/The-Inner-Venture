<script setup lang="ts">
// 對手：頭像、名字、現在的狀態。右邊可以放別的東西。
import { AvatarBlob } from '@/ui'

defineProps<{ name: string; seed: number; assetId?: string; note: string; busy: boolean }>()
</script>

<template>
  <div class="rival" data-part="rival">
    <AvatarBlob :seed="seed" :asset-id="assetId" :size="40" shape="round" />
    <div class="who">
      <span class="line"><span class="name">{{ name }}</span><slot name="mark" /></span>
      <span class="note" role="status" :data-busy="busy || undefined">{{ note }}</span>
    </div>
    <slot />
  </div>
</template>

<style scoped>
@layer features {
  .rival { display: flex; align-items: center; gap: 10px; min-height: 44px; }
  .who { flex: 1 0 auto; min-width: 0; max-width: 50%; display: flex; flex-direction: column; gap: 1px; }
  .who:last-child { flex: 1; max-width: none; }
  .line { display: flex; align-items: center; gap: 7px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
  .note { font-size: 12px; color: var(--text-soft); }
}
</style>
