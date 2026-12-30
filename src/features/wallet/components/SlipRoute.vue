<script setup lang="ts">
// 誰轉給誰：兩個頭像，中間一條線和一枚走過去的硬幣。收了就停在對方那邊，退回就回到自己這邊。
import { AvatarBlob } from '@/ui'
import type { Face } from '../composables/useWallet'

defineProps<{ from: Face; to: Face; size?: number; state?: 'open' | 'done' | 'back' | 'late' }>()
</script>

<template>
  <div class="route" :data-state="state ?? 'open'">
    <span class="who"><AvatarBlob :seed="from.seed" :asset-id="from.avatarId" :size="size ?? 46" shape="round" /><span>{{ from.name }}</span></span>
    <span class="way" aria-hidden="true"><i /></span>
    <span class="who"><AvatarBlob :seed="to.seed" :asset-id="to.avatarId" :size="size ?? 46" shape="round" /><span>{{ to.name }}</span></span>
  </div>
</template>

<style scoped>
@layer features {
  .route { display: grid; grid-template-columns: 76px minmax(0, 1fr) 76px; align-items: start; }
  .who { min-width: 0; display: grid; justify-items: center; gap: 5px; font-size: 12.500px; line-height: 1.35; color: var(--slip-soft); }
  .who > span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .way { position: relative; height: 46px; display: grid; align-items: center; }
  .way::before { content: ''; border-top: 2px dashed rgb(var(--slip-line-rgb) / 0.4); }
  .way::after { content: ''; position: absolute; right: 1px; top: 50%; width: 8px; height: 8px; border: solid rgb(var(--slip-line-rgb) / 0.7); border-width: 2px 2px 0 0; translate: 0 -50%; rotate: 45deg; }
  i { position: absolute; top: 50%; left: 50%; width: 22px; height: 22px; margin: -11px; border-radius: 50%; background: radial-gradient(circle at 34% 28%, var(--packet-paper), var(--packet-gold) 45%, var(--packet-gold-deep)); box-shadow: 0 2px 5px rgb(var(--slip-line-rgb) / 0.4), inset 0 0 0 2px rgb(var(--packet-foil-rgb) / 0.7); }
  [data-state='done'] i { left: calc(100% - 18px); }
  [data-state='back'] i, [data-state='late'] i { left: 18px; }
  [data-state='back'] .way::after, [data-state='late'] .way::after { right: auto; left: 1px; rotate: -135deg; }
  @media (prefers-reduced-motion: no-preference) {
    i { transition: left 700ms 420ms cubic-bezier(0.5, 0, 0.2, 1); }
    [data-state='open'] i { animation: go 2.600s cubic-bezier(0.5, 0, 0.3, 1) infinite; }
    @keyframes go { 0% { left: 8%; opacity: 0; scale: 0.6; } 18% { opacity: 1; scale: 1; } 72% { opacity: 1; scale: 1; } 90%, 100% { left: 90%; opacity: 0; scale: 0.6; } }
  }
}
</style>
