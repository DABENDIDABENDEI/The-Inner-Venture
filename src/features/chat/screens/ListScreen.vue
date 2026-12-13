<script setup lang="ts">
// 對話列表：置頂的他、其他聊天，未讀數字。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, AvatarBlob, CountBadge, GlassButton, Icon, ListRow, showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('chat', (r: ChatRepo) => r.listThreads())
const q = ref('')
const list = computed(() => (data.value ?? []).filter((x) => !q.value.trim() || x.contact.name.includes(q.value.trim()) || x.last.includes(q.value.trim())))
</script>

<template>
  <AppScreen screen="chat-list" feature="chat" :title="t('chat.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('chat.new')" @click="showToast(t('chat.soon'))"><Icon name="plus" /></GlassButton>
    </template>
    <label class="search">
      <Icon name="search" :size="18" />
      <input v-model="q" type="search" :placeholder="t('chat.search')" :aria-label="t('chat.search')">
    </label>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="list">
        <RouterLink v-for="th in list" :key="th.contact.id" :to="featureRoute('chat', 'room', { id: th.contact.id })" class="link">
          <ListRow :title="th.contact.name" :subtitle="th.last" :state="th.unread ? 'highlight' : 'normal'">
            <template #lead><AvatarBlob :seed="th.contact.seed" :size="48" /></template>
            <template #trail>
              <span class="trail">
                <span class="time">{{ th.time }}</span>
                <span class="tags">
                  <Icon v-if="th.contact.pinned" name="star" :size="12" class="pin" />
                  <CountBadge :count="th.unread" :label="t('chat.unread', { n: th.unread })" />
                </span>
              </span>
            </template>
          </ListRow>
        </RouterLink>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .search {
    height: 44px; padding: 0 14px; border-radius: 22px; display: flex; align-items: center; gap: 8px; margin-bottom: 14px;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .search input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: inherit; font: inherit; font-size: 14px; outline: none; }
  .search input::placeholder { color: var(--text-faint); }
  .list { display: flex; flex-direction: column; gap: 10px; }
  .link { color: inherit; text-decoration: none; }
  .trail { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
  .time { font-size: 11px; opacity: 0.7; }
  .tags { display: flex; align-items: center; gap: 6px; min-height: 18px; }
  .pin { color: var(--accent); }
}
</style>
