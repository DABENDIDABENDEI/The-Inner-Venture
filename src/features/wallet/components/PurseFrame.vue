<script setup lang="ts">
// 布做的錢包框，上面有扣子，裡面是一張單子。轉帳要填的和打開後看的都用這個。
import type { DealKind, Wrap } from '../types'
import ClaspArt from './art/ClaspArt.vue'
import WrapPatch from './WrapPatch.vue'

defineProps<{ wrap: Wrap; tint: DealKind; open?: boolean }>()
</script>

<template>
  <WrapPatch class="frame" :wrap="wrap" :tint="tint" ground="tint" :gap="4">
    <ClaspArt class="clasp" :wrap="wrap" :open="open" />
    <div class="inner"><slot /></div>
  </WrapPatch>
</template>

<style scoped>
@layer features {
  .frame { --r: calc(var(--w-r) + 14px); margin-top: 40px; padding: 13px; }
  .clasp { position: absolute; z-index: 1; top: -41px; left: 50%; width: 132px; translate: -50% 0; }
  .inner { min-width: 0; padding: 28px 16px 16px; border: 2px solid var(--w-line); border-radius: calc(var(--w-r) + 2px); background: var(--tint-page); }
  [data-wrap='stamp'] .inner, [data-wrap='comic'] .inner { border-radius: 3px; }
}
</style>
