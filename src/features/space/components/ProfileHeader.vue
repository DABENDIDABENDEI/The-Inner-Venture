<script setup lang="ts">
// 空間頂部＝我的主頁：一條封面、我的頭像和名字（點頭像換身分）、簽名、動態數和訪客數。盡量矮，留位置給動態。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { SpaceProfile } from '../types'

const emit = defineEmits<{ switch: [] }>()
defineProps<{ profile: SpaceProfile; count: number }>()
const { t } = useI18n()
</script>

<template>
  <section class="hero" data-part="space-hero">
    <div class="cover" />
    <div class="me">
      <button type="button" class="ava" data-role="me" :aria-label="t('space.switchMe', { name: profile.me.name })" @click="emit('switch')"><AvatarBlob :seed="profile.me.seed" :size="56" shape="round" /></button>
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
    background: var(--space-cover), var(--glass-bg);
  }
  .me { display: flex; align-items: flex-start; gap: 10px; margin-top: -24px; padding-inline: 12px; }
  .ava { flex: none; border: 2px solid rgb(var(--ink-rgb) / 0.85); border-radius: 50%; }
  .who { flex: 1; min-width: 0; padding-top: 26px; }
  .name { font-size: 15px; letter-spacing: 1px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sign { font-size: 13.5px; line-height: 1.3; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .stats { flex: none; display: flex; gap: 12px; padding-top: 28px; font-size: 10.5px; opacity: 0.85; }
  .stats span { display: flex; flex-direction: column; align-items: center; line-height: 1.3; }
  .stats b { font-size: 15px; font-weight: var(--weight-regular); }
}
</style>
