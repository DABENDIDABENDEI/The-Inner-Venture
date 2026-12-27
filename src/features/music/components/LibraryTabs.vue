<script setup lang="ts">
// 資料夾式分頁：選中的分頁和下面的面板連在一起。
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import type { LibTab } from '../types'
const model = defineModel<LibTab>({ required: true })
const { t } = useI18n()
const TABS: { id: LibTab; icon: IconName }[] = [{ id: 'favs', icon: 'heart' }, { id: 'playlists', icon: 'archive' }, { id: 'recent', icon: 'clock' }]
</script>

<template>
  <div role="tablist" :aria-label="t('music.library.title')" class="tabs" data-part="tabs">
    <button
      v-for="tab in TABS" :key="tab.id" type="button" role="tab" class="tab" :aria-selected="model === tab.id"
      :data-state="model === tab.id ? 'on' : 'off'" @click="model = tab.id"
    >
      <Icon :name="tab.icon" :size="15" /><span>{{ t(`music.library.tabs.${tab.id}`) }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .tabs { margin-top: 16px; height: 44px; flex: none; position: relative; z-index: 2; display: flex; align-items: flex-end; gap: 8px; }
  .tab {
    width: 76px; height: 34px; margin-bottom: 6px; flex: none; border-radius: 17px; display: flex; align-items: center; justify-content: center; gap: 5px;
    border: 1px solid var(--ghost-border); background: var(--round-btn-bg); font-size: 12px; color: inherit; opacity: 0.85;
  }
  .tab[data-state='on'] {
    width: 84px; height: 44px; margin-bottom: -1px; border-radius: 20px 20px 0 0; border-color: var(--glass-border); border-bottom: 0;
    background: var(--panel-bg); box-shadow: var(--soft-glow, 0 -6px 14px var(--hairline)); font-size: 13px; font-weight: var(--weight-regular); opacity: 1;
  }
}
</style>
