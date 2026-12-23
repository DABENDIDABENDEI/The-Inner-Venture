<script setup lang="ts">
// 空間：打開就是我的主頁。頂部是我的頭像和簽名，下面是發動態的入口，再下面分「我的動態」「他的動態」。
import { computed, ref } from 'vue'
import { setMe, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassButton, GlassCard, Icon, IdentitySheet, SegmentTabs, showToast } from '@/ui'
import ProfileHeader from '../components/ProfileHeader.vue'
import PostCard from '../components/PostCard.vue'
import ComposeSheet from '../components/ComposeSheet.vue'
import { useSpaceFeed } from '../composables/useSpace'

const { t } = useI18n()
const { data, loading, error, reload, me, like, publish } = useSpaceFeed()
const composing = ref(false)
const choosing = ref(false)
const tab = ref<'me' | 'him'>('me')
const tabs = computed(() => [{ id: 'me', label: t('space.tabs.me') }, { id: 'him', label: t('space.tabs.him') }])
const mine = computed(() => data.value?.posts.filter((p) => p.author === 'me' && (!p.personaId || p.personaId === me.value?.id)) ?? [])
const shown = computed(() => (tab.value === 'me' ? mine.value : data.value?.posts.filter((p) => p.author === 'him') ?? []))

async function onPublish(text: string, photos: number[], asks: string[]): Promise<void> {
  await publish(text, photos, asks)
  composing.value = false
  tab.value = 'me'
  showToast(t('space.published'))
}
/** 換成另一個你：主頁、之後的動態和留言都是那個你的。已經開始的聊天不受影響。 */
async function become(next: Me): Promise<void> {
  await setMe(next.id)
  await reload()
  showToast(t('space.switched', { name: next.name }))
}
</script>

<template>
  <AppScreen screen="space" feature="space" :title="t('space.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('space.compose')" @click="composing = true"><Icon name="edit" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-if="data && me">
        <ProfileHeader :profile="data.profile" :count="mine.length" @switch="choosing = true" />
        <GlassCard as="button" radius="card" pad="8px 12px" class="compose" @click="composing = true">
          <AvatarBlob :seed="me.seed" :size="30" shape="round" />
          <span class="ph">{{ t('space.placeholder') }}</span>
          <Icon name="photo" :size="18" class="ph-icon" />
        </GlassCard>
        <SegmentTabs v-model="tab" :items="tabs" :label="t('space.tabsLabel')" class="tabs" />
        <EmptyState v-if="!shown.length" :text="t('space.empty')" />
        <div class="feed">
          <PostCard v-for="p in shown" :key="p.id" :post="p" preview @like="like" />
        </div>
      </template>
    </AsyncBlock>
    <ComposeSheet v-model:open="composing" :me="me" @publish="onPublish" @switch="choosing = true" />
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('space.switchHint')" @pick="become" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .tabs { margin-bottom: 10px; }
  .compose { width: 100%; display: flex; align-items: center; gap: 10px; margin-bottom: 10px; text-align: left; color: inherit; }
  .ph { flex: 1; font-size: 13px; color: var(--text-faint); }
  .ph-icon { opacity: 0.7; }
  .feed { display: flex; flex-direction: column; gap: 12px; }
}
</style>
