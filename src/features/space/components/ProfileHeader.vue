<script setup lang="ts">
// 空間頂部：封面、兩個人的頭像疊在一起、簽名、訪客和動態數。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { SpaceProfile } from '../types'

defineProps<{ profile: SpaceProfile; count: number }>()
const { t } = useI18n()
</script>

<template>
  <section class="hero" data-part="space-hero">
    <div class="cover" />
    <div class="avatars">
      <AvatarBlob :seed="profile.him.seed" :size="64" shape="round" class="a1" />
      <AvatarBlob :seed="profile.me.seed" :size="64" shape="round" class="a2" />
    </div>
    <p class="names">{{ t('space.ours', { a: profile.him.name, b: profile.me.name }) }}</p>
    <p class="sign serif">{{ profile.sign }}</p>
    <div class="stats">
      <span><b>{{ count }}</b>{{ t('space.posts') }}</span>
      <span><b>{{ profile.visitors }}</b>{{ t('space.visitors') }}</span>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .hero { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; margin-bottom: 16px; }
  .cover {
    width: 100%; height: 120px; border-radius: 22px; border: 1px solid var(--glass-border);
    background: radial-gradient(circle at 25% 30%, rgba(255, 230, 240, 0.9), transparent 55%), radial-gradient(circle at 80% 70%, rgba(170, 190, 255, 0.85), transparent 60%), var(--glass-bg);
  }
  .avatars { display: flex; margin-top: -34px; }
  .avatars > * { border: 2px solid rgba(255, 255, 255, 0.85); border-radius: 50%; }
  .a2 { margin-left: -16px; }
  .names { margin-top: 8px; font-size: 15px; letter-spacing: 2px; }
  .sign { font-size: 16px; opacity: 0.85; margin-top: 2px; }
  .stats { display: flex; gap: 22px; margin-top: 10px; font-size: 11px; opacity: 0.8; }
  .stats b { font-size: 15px; font-weight: var(--weight-regular); margin-right: 4px; }
}
</style>
