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
      <span class="inner"><AvatarBlob :seed="avatarSeed" :size="76" shape="round" :muted="muted" /></span>
    </span>
  </section>
</template>

<style scoped>
@layer features {
  .banner { margin-top: 12px; height: 124px; flex: none; display: flex; align-items: center; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .motto { font-size: 15px; line-height: 1.4; opacity: 0.8; }
  .sub { font-size: 11.5px; line-height: 1.5; opacity: 0.85; }
  .ring {
    width: 118px; height: 118px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: rgba(200, 215, 255, 0.1); box-shadow: 0 0 0 1px var(--sms-line), 0 0 26px var(--sms-glow);
  }
  .inner { width: 94px; height: 94px; border-radius: 50%; background: rgba(10, 12, 30, 0.55); display: flex; align-items: center; justify-content: center; }
  @container phone (max-height: 450px) { .ring { width: 64px; height: 64px; } .inner { transform: scale(.58); flex: none; } }
}
</style>
