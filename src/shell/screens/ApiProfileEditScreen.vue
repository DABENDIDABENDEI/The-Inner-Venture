<script setup lang="ts">
// 編輯一組 API 配置。改了就存；可以測試連線、設成目前用的、建立副本、刪除。
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { activeProfile, duplicateProfile, getProfile, isNetworkError, removeProfile, setActiveProfile, testConnection } from '@/core/ai'
import { AppScreen, EmptyState, GlassButton, Icon, ModalDialog, showToast } from '@/ui'
import SettingsGroup from '../components/SettingsGroup.vue'
import SettingsRow from '../components/settings/SettingsRow.vue'
import ConnectionFields from '../components/settings/api/ConnectionFields.vue'
import ModelField from '../components/settings/api/ModelField.vue'
import ParamFields from '../components/settings/api/ParamFields.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const backTo = window.history.state?.back === '/settings' ? '/settings' : '/settings/api'
const profile = computed(() => getProfile(String(route.params.id)))
const inUse = computed(() => !!profile.value && activeProfile.value?.id === profile.value.id)
const testing = ref(false)
const result = ref<{ ok: boolean; text: string } | null>(null)
const confirming = ref(false)

async function test(): Promise<void> {
  const p = profile.value
  if (!p) return
  if (!p.endpoint || !p.apiKey || !p.model) { result.value = { ok: false, text: t('shell.api.needAll') }; return }
  testing.value = true
  result.value = null
  try {
    const reply = await testConnection(p)
    result.value = { ok: true, text: reply ? t('shell.api.testOkReply', { reply }) : t('shell.api.testOk') }
  } catch (e) {
    result.value = { ok: false, text: isNetworkError(e) ? t('shell.api.cors') : (e as Error).message }
  } finally {
    testing.value = false
  }
}
function use(): void {
  if (!profile.value) return
  setActiveProfile(profile.value.id)
  showToast(t('shell.settings.switched'))
}
function copy(): void {
  const p = profile.value && duplicateProfile(profile.value.id, t('shell.api.copyName', { name: profile.value.name }))
  if (p) void router.replace({ name: 'settings-api-edit', params: { id: p.id } })
}
function remove(): void {
  if (profile.value) removeProfile(profile.value.id)
  void router.replace({ name: 'settings-api' })
}
</script>

<template>
  <AppScreen screen="settings-api-edit" :title="profile?.name || t('shell.api.untitled')" :back-to="backTo">
    <EmptyState v-if="!profile" :text="t('shell.api.missing')" />
    <template v-else>
      <SettingsGroup :title="t('shell.api.connection')">
        <ConnectionFields :profile="profile" @provider="result = null" />
      </SettingsGroup>
      <SettingsGroup :title="t('shell.api.modelTest')">
        <ModelField :profile="profile" />
        <div class="test">
          <GlassButton variant="ghost" size="sm" block :disabled="testing" @click="test">
            <Icon name="bolt" :size="16" />{{ t(testing ? 'shell.api.testing' : 'shell.api.test') }}
          </GlassButton>
          <p v-if="result" class="res" :data-state="result.ok ? 'ok' : 'error'" role="status">{{ result.text }}</p>
        </div>
      </SettingsGroup>
      <SettingsGroup :title="t('shell.api.params')" :note="t('shell.api.paramsNote')">
        <ParamFields :params="profile.params" />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow v-if="!inUse" icon="check" tint="green" :title="t('shell.api.use')" action @action="use" />
        <SettingsRow v-else icon="check" tint="green" :title="t('shell.settings.inUse')" />
        <SettingsRow icon="list-add" tint="blue" :title="t('shell.api.duplicate')" action @action="copy" />
        <SettingsRow icon="trash" tint="pink" :title="t('shell.api.delete')" action @action="confirming = true" />
      </SettingsGroup>
      <ModalDialog
        v-model:open="confirming" :title="t('shell.api.deleteTitle', { name: profile.name })" :message="t('shell.api.deleteBody')"
        :confirm-text="t('shell.api.delete')" danger @confirm="remove"
      />
    </template>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .test { padding: 0 var(--row-pad) 14px; display: flex; flex-direction: column; gap: 8px; }
  .res { margin: 0 8px; font-size: 11.5px; line-height: 1.5; word-break: break-word; }
  .res[data-state='ok'] { color: var(--ok); }
  .res[data-state='error'] { color: var(--danger); }
}
</style>
