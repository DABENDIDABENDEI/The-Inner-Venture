<script setup lang="ts">
// API 配置清單：點左邊切換目前用的，點右邊的箭頭編輯，下面新建一組；最下面挑一組當備用。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { activeProfile, backupId, backupProfile, endpointHost, profiles, providerInfo, setActiveProfile } from '@/core/ai'
import { AppScreen, ChoiceSheet, Icon, showToast } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { useNewProfile } from '../composables/useNewProfile'

const { t } = useI18n()
const router = useRouter()

function use(id: string): void {
  if (activeProfile.value?.id === id) return
  setActiveProfile(id)
  showToast(t('shell.settings.switched'))
}
const choosing = ref(false)
const backups = computed(() => [{ id: '', label: t('shell.api.backupNone') }, ...profiles.map((p) => ({ id: p.id, label: p.name || t('shell.api.untitled'), sub: p.model || t('shell.api.noModel') }))])
const add = useNewProfile()
const edit = (id: string) => router.push({ name: 'settings-api-edit', params: { id } })
</script>

<template>
  <AppScreen screen="settings-api" :title="t('shell.settings.apiProfiles')" help="shell.api.help" back-to="/settings">
    <SettingsGroup :note="t(profiles.length ? 'shell.api.listNote' : 'shell.api.emptyNote')">
      <div v-for="p in profiles" :key="p.id" class="profile" data-part="list-row">
        <button type="button" class="pick" :aria-pressed="activeProfile?.id === p.id" @click="use(p.id)">
          <span class="radio" :data-state="activeProfile?.id === p.id ? 'on' : 'off'" aria-hidden="true">
            <Icon v-if="activeProfile?.id === p.id" name="check" :size="14" />
          </span>
          <span class="text">
            <span class="name">
              <span class="n">{{ p.name || t('shell.api.untitled') }}</span>
              <span class="tag">{{ providerInfo(p.provider).name || t('shell.api.custom') }}</span>
            </span>
            <span class="meta">{{ p.model || t('shell.api.noModel') }} · {{ endpointHost(p.endpoint) || t('shell.api.noEndpoint') }}</span>
          </span>
        </button>
        <button type="button" class="more" :aria-label="t('shell.api.editOf', { name: p.name })" @click="edit(p.id)"><Icon name="forward" :size="18" /></button>
      </div>
      <SettingsRow icon="plus" tint="blue" :title="t('shell.api.add')" action @action="add" />
    </SettingsGroup>
    <SettingsGroup v-if="profiles.length" :note="t('shell.api.backupNote')">
      <SettingsRow icon="swap" tint="purple" data-set="backup" :title="t('shell.api.backup')" :value="backupProfile ? backupProfile.name || t('shell.api.untitled') : t('shell.api.backupNone')" action @action="choosing = true" />
    </SettingsGroup>
    <ChoiceSheet v-model:open="choosing" v-model="backupId" :title="t('shell.api.backup')" :options="backups" />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .profile { position: relative; display: flex; align-items: center; }
  .profile + .profile::before, .profile + .row::before { content: ''; position: absolute; top: 0; left: 50px; right: 0; border-top: 1px solid var(--hairline); }
  .pick { flex: 1; min-width: 0; padding: 12px 0 12px var(--row-pad); display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; }
  .radio { flex: none; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1.5px solid var(--glass-border); }
  .radio[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); border-color: transparent; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 15px; }
  .n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { flex: none; height: 20px; padding: 0 8px; border-radius: 10px; font-size: 10.5px; line-height: 20px; border: 1px solid var(--ghost-border); }
  .meta { font-size: 13px; color: var(--settings-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .more { flex: none; width: calc(18px + 2 * var(--row-pad)); height: 56px; display: flex; align-items: center; justify-content: center; color: inherit; opacity: 0.7; }
}
</style>
