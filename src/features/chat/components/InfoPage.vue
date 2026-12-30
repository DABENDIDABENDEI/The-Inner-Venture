<script setup lang="ts">
// 聊天信息和群聊信息共用的外框：右上角的「⋯」、讀取中和找不到、最下面一排刪除類的按鈕。
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, EmptyState, Icon } from '@/ui'

defineProps<{ screen: string; title: string; back: string; loading: boolean; error: unknown; ready: boolean; more: string }>()
defineEmits<{ retry: []; more: [] }>()
const { t } = useI18n()
</script>

<template>
  <AppScreen :screen="screen" feature="chat" :title="title" help="" :back-to="back" frost class="settings" :aria-label="t('chat.more')">
    <template #end>
      <button v-if="ready" class="more" type="button" :aria-label="more" @click="$emit('more')"><Icon name="more" :stroke-width="3.2" /></button>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="$emit('retry')">
      <EmptyState v-if="!ready" :text="t('chat.missing')" />
      <div v-else class="page">
        <slot />
        <div class="end"><slot name="end" /></div>
      </div>
    </AsyncBlock>
    <slot name="sheets" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .settings { color: var(--text); text-shadow: none; }
  .more { color: var(--text-soft); }
  .more svg { transform: rotate(90deg); }
  .settings :deep([data-back]), .more { width: 44px; height: 44px; display: grid; place-items: center; border: none; background: none; box-shadow: none; }
  .settings :deep([data-back]) { color: inherit; }
  .settings :deep(.title) { font-size: 17px; letter-spacing: normal; font-weight: 600; }
  .page { max-width: 540px; margin: auto; padding-bottom: 18px; }
  .end { display: grid; gap: 8px; padding: 12px 0; }
  .end > :slotted(button) { color: var(--danger); min-height: 46px; font-size: 16px; }
}
</style>
