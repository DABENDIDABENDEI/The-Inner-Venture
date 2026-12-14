<script setup lang="ts">
// API 配置：每一組的名字、模型、網址、用在哪些功能。點一組就改用那一組。
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, Icon, showToast } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import { setActiveApi, useApiProfiles } from '../composables/useApiProfiles'

const { t } = useI18n()
const { data, loading, error, reload, active } = useApiProfiles()

function use(id: string): void {
  setActiveApi(id)
  showToast(t('shell.settings.switched'))
}
</script>

<template>
  <AppScreen screen="settings-api" :title="t('shell.settings.apiProfiles')" back-to="/settings">
    <AsyncBlock :loading="loading" :error="error" :empty="!data?.length" @retry="reload">
      <SettingsGroup :note="t('shell.settings.apiNote')">
        <button
          v-for="p in data" :key="p.id" type="button" class="profile" data-part="list-row"
          :aria-pressed="active?.id === p.id" @click="use(p.id)"
        >
          <span class="text">
            <span class="name">{{ p.name }}<span v-if="active?.id === p.id" class="tag">{{ t('shell.settings.inUse') }}</span></span>
            <span class="meta">{{ p.model }} · {{ p.baseUrl }}</span>
            <span class="meta">{{ t('shell.settings.slots', { slots: p.slots.join(' / ') }) }}</span>
          </span>
          <Icon v-if="active?.id === p.id" name="check" :size="18" />
        </button>
      </SettingsGroup>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .profile { width: 100%; padding: 12px 16px; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; }
  .profile + .profile { border-top: 1px solid var(--hairline); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 15px; display: flex; align-items: center; gap: 8px; }
  .tag { height: 20px; padding: 0 8px; border-radius: 10px; font-size: 10.5px; line-height: 20px; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .meta { font-size: 11.5px; opacity: 0.8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
