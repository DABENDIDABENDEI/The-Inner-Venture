<script setup lang="ts">
// 空間：你們兩個人的動態。頂部是封面和簽名，下面是發動態的入口和動態列表。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassButton, GlassCard, Icon, showToast } from '@/ui'
import ProfileHeader from '../components/ProfileHeader.vue'
import PostCard from '../components/PostCard.vue'
import ComposeSheet from '../components/ComposeSheet.vue'
import { useSpaceFeed } from '../composables/useSpace'

const { t } = useI18n()
const { data, loading, error, reload, people, like, publish } = useSpaceFeed()
const composing = ref(false)

async function onPublish(text: string, photos: number[]): Promise<void> {
  await publish(text, photos)
  composing.value = false
  showToast(t('space.published'))
}
</script>

<template>
  <AppScreen screen="space" feature="space" :title="t('space.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('space.compose')" @click="composing = true"><Icon name="edit" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-if="data && people">
        <ProfileHeader :profile="data.profile" :count="data.posts.length" />
        <GlassCard as="button" radius="card" pad="12px 14px" class="compose" @click="composing = true">
          <AvatarBlob :seed="people.me.seed" :size="34" shape="round" />
          <span class="ph">{{ t('space.placeholder') }}</span>
          <Icon name="photo" :size="18" class="ph-icon" />
        </GlassCard>
        <EmptyState v-if="!data.posts.length" :text="t('space.empty')" />
        <div class="feed">
          <PostCard v-for="p in data.posts" :key="p.id" :post="p" :people="people" preview @like="like" />
        </div>
      </template>
    </AsyncBlock>
    <ComposeSheet v-model:open="composing" @publish="onPublish" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .compose { width: 100%; display: flex; align-items: center; gap: 10px; margin-bottom: 14px; text-align: left; color: inherit; }
  .ph { flex: 1; font-size: 13px; color: var(--text-faint); }
  .ph-icon { opacity: 0.7; }
  .feed { display: flex; flex-direction: column; gap: 12px; }
}
</style>
