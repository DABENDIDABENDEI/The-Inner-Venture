<script setup lang="ts">
import { AvatarBlob } from '@/ui'

defineProps<{ motto: string; sub: string; avatarSeed: number; muted?: boolean }>()
</script>

<template>
  <section class="banner">
    <div class="text">
      <span class="serif motto">{{ motto }}</span>
      <span class="sub">{{ sub }}</span>
    </div>
    <span class="ring" aria-hidden="true">
      <span class="inner"><AvatarBlob :seed="avatarSeed" :size="40" shape="round" :muted="muted" /></span>
    </span>
  </section>
</template>

<style scoped>
@layer features {
  .banner { margin-top: 8px; height: 64px; flex: none; display: flex; align-items: center; gap: 12px; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .motto { font-size: 14px; line-height: 1.35; opacity: 0.8; }
  .sub { font-size: 11.5px; line-height: 1.5; opacity: 0.85; }
  .ring {
    width: 60px; height: 60px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: rgb(var(--line-rgb) / 0.1); box-shadow: 0 0 0 1px var(--sms-line), 0 0 26px var(--sms-glow);
  }
  .inner { width: 50px; height: 50px; border-radius: 50%; background: rgb(var(--well-rgb) / 0.55); display: flex; align-items: center; justify-content: center; }
}
</style>
