<script setup lang="ts">
// 搜尋頁頂端：回桌面、搜尋框、我的音樂（頭像）。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { HelpButton, Icon, useBack } from '@/ui'
import CoverTile from './CoverTile.vue'
const query = defineModel<string>({ required: true })
defineProps<{ avatar: { cover: number; pic?: string } }>()
defineEmits<{ enter: [] }>()
const { t } = useI18n()
const back = useBack()
</script>

<template>
  <div class="bar" data-part="search-bar">
    <button type="button" data-back class="round" :aria-label="t('common.back')" @click="back()"><Icon name="back" :size="18" /></button>
    <label class="field">
      <Icon name="search" :size="18" />
      <input v-model="query" type="search" enterkeyhint="search" :aria-label="t('music.search')" :placeholder="t('music.searchPlaceholder')" @keyup.enter="$emit('enter')">
      <button v-if="query" type="button" class="clear" :aria-label="t('music.clear')" @click="query = ''"><Icon name="close" :size="16" /></button>
    </label>
    <HelpButton help-key="music.help" :title="t('music.name')" />
    <RouterLink class="round me" :to="featureRoute('music', 'library')" :aria-label="t('music.library.title')">
      <CoverTile :item="avatar" :size="26" shape="round" />
    </RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .bar { display: flex; align-items: center; gap: 10px; height: var(--bar-height); margin-inline: -4px; padding-inline: 4px; flex: none; }
  .round {
    position: relative; width: var(--bar-button); height: var(--bar-button); flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline)); color: inherit;
  }
  .round::after { content: ''; position: absolute; inset: -6px -4px; }
  .me { padding: 2px; }
  .field {
    flex: 1; min-width: 0; height: var(--bar-height); padding: 0 4px 0 12px; border-radius: 17px; display: flex; align-items: center; gap: 8px;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: inherit; font: inherit; font-size: 15px; outline: none; text-shadow: inherit; }
  input::-webkit-search-cancel-button { display: none; }
  .clear { width: 32px; height: 32px; flex: none; display: flex; align-items: center; justify-content: center; opacity: 0.8; }
}
</style>
