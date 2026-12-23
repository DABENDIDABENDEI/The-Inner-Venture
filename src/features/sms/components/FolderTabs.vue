<script setup lang="ts">
// 資料夾式分頁：選中的分頁跟下面的面板接在一起。
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import type { SmsTab } from '../composables/useSmsHome'

const model = defineModel<SmsTab>({ required: true })
defineProps<{ unread: number }>()
const { t } = useI18n()
const TABS: { id: SmsTab; icon: IconName }[] = [
  { id: 'all', icon: 'eye' }, { id: 'unread', icon: 'eye-closed' }, { id: 'blocked', icon: 'eye-off' },
]
</script>

<template>
  <div role="tablist" :aria-label="t('sms.tabsLabel')" class="tabs" data-part="tabs">
    <button
      v-for="tab in TABS" :key="tab.id" type="button" role="tab" class="tab" :data-tab="tab.id"
      :aria-selected="model === tab.id" :data-state="model === tab.id ? 'on' : 'off'" @click="model = tab.id"
    >
      <Icon :name="tab.icon" :size="16" />
      <span>{{ t(`sms.tabs.${tab.id}`) }}</span>
      <span v-if="tab.id === 'unread' && unread" class="badge" data-part="badge">{{ unread }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .tabs { position: relative; z-index: 2; height: 46px; flex: none; display: flex; align-items: flex-end; gap: 8px; }
  .tab {
    position: relative; flex: 0 1 96px; min-width: 0; height: 36px; margin-bottom: 6px; border-radius: 18px;
    display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px;
    border: 1px solid var(--ghost-border); background: var(--round-btn-bg); opacity: 0.88;
  }
  .tab[data-tab='blocked'][data-state='off'] { color: var(--danger); }
  .tab[data-state='on'] {
    flex-basis: 104px; height: 46px; margin-bottom: -1px; border-radius: 20px 20px 0 0; border-bottom: 0; opacity: 1;
    border-color: var(--sms-line); background: var(--sms-panel); box-shadow: 0 -6px 14px var(--sms-glow-soft);
    font-size: 13.5px; font-weight: var(--weight-regular); color: var(--sms-ink);
  }
  .badge {
    position: absolute; right: -4px; top: -6px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
    background: var(--badge-bg); color: var(--badge-text); font-size: 10.5px; line-height: 18px; text-shadow: none; box-shadow: var(--badge-glow);
  }
  @container phone (min-width: 1000px) {
    .tabs { height: auto; flex-direction: column; align-items: stretch; gap: 6px; }
    .tab, .tab[data-state='on'] { flex: none; height: 44px; margin: 0; padding: 0 16px; justify-content: flex-start; gap: 10px; border: 1px solid transparent; border-radius: 16px; background: none; box-shadow: none; font-size: 13.5px; }
    .tab[data-state='on'] { border-color: var(--sms-line); background: var(--sms-panel); }
    .badge { position: static; margin-left: auto; }
  }
}
</style>
