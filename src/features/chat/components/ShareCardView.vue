<script setup lang="ts">
// 分享到聊天的小卡：封面、標題、一行說明，點開回到原本的 App。
import { featureRoute, isUsable, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { CardCover } from '@/ui'

defineProps<{ card: ShareCard }>()
const { t } = useI18n()
</script>

<template>
  <div class="card">
    <CardCover v-if="card.seed !== undefined || card.src || card.icon" :seed="card.seed" :src="card.src" :icon="card.icon" />
    <span class="main">
      <span class="title">{{ card.title }}</span>
      <span v-if="card.note" class="note">{{ card.note }}</span>
    </span>
    <RouterLink v-if="card.link && isUsable(card.link.feature)" class="go" :to="featureRoute(card.link.feature, card.link.screen, card.link.query)" @click.stop>{{ t('chat.share.open') }}</RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .card { display: flex; align-items: center; gap: 10px; min-width: min(220px, 100%); }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 14px; }
  .note { font-size: 12px; line-height: 1.5; opacity: 0.85; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .go { flex: none; min-height: 32px; display: flex; align-items: center; padding: 0 10px; border: 1px solid currentColor; border-radius: var(--radius-pill); color: inherit; font-size: 12px; text-decoration: none; }
}
</style>
