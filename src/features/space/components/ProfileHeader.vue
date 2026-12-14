<script setup lang="ts">
// 空間頂部＝我的主頁：一條封面、我的頭像和名字、簽名、動態數和訪客數。盡量矮，留位置給動態。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { SpaceProfile } from '../types'

defineProps<{ profile: SpaceProfile; count: number }>()
const { t } = useI18n()
</script>

<template>
  <section class="hero" data-part="space-hero">
    <div class="cover" />
    <div class="me">
      <AvatarBlob :seed="profile.me.seed" :size="56" shape="round" class="ava" />
      <div class="who">
        <p class="name">{{ profile.me.name }}</p>
        <p class="sign serif">{{ profile.sign }}</p>
      </div>
      <div class="stats">
        <span><b>{{ count }}</b>{{ t('space.posts') }}</span>
        <span><b>{{ profile.visitors }}</b>{{ t('space.visitors') }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .hero { margin-bottom: 10px; }
  .cover {
    height: 64px; border-radius: 18px; border: 1px solid var(--glass-border);
    background: radial-gradient(circle at 25% 30%, rgba(255, 230, 240, 0.9), transparent 55%), radial-gradient(circle at 80% 70%, rgba(170, 190, 255, 0.85), transparent 60%), var(--glass-bg);
  }
  .me { display: flex; align-items: flex-start; gap: 10px; margin-top: -24px; padding-inline: 12px; }
  .ava { flex: none; border: 2px solid rgba(255, 255, 255, 0.85); border-radius: 50%; }
  .who { flex: 1; min-width: 0; padding-top: 26px; }
  .name { font-size: 15px; letter-spacing: 1px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sign { font-size: 13.5px; line-height: 1.3; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .stats { flex: none; display: flex; gap: 12px; padding-top: 28px; font-size: 10.5px; opacity: 0.85; }
  .stats span { display: flex; flex-direction: column; align-items: center; line-height: 1.3; }
  .stats b { font-size: 15px; font-weight: var(--weight-regular); }
}
</style>
