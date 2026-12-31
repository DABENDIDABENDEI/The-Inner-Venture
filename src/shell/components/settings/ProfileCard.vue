<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { activeProfile as profile, endpointHost, profiles, providerInfo, setActiveProfile } from '@/core/ai'
import { ChoiceSheet, Icon, showToast } from '@/ui'
import { useNewProfile } from '../../composables/useNewProfile'

const { t } = useI18n()
const add = useNewProfile()
const picking = ref(false)
const options = computed(() => profiles.map(p => ({ id: p.id, label: p.name || t('shell.api.untitled'), sub: p.model })))
const current = computed({
  get: () => profile.value?.id ?? '',
  set: (id: string) => {
    setActiveProfile(id)
    showToast(t('shell.settings.switched'))
  },
})
</script>

<template>
  <section class="profile" data-part="settings-profile" :aria-label="t('shell.settings.apiProfiles')">
    <template v-if="profile">
      <RouterLink class="edit" :to="{ name: 'settings-api-edit', params: { id: profile.id } }">
        <span class="label">{{ t('shell.settings.apiProfiles') }} · {{ t('shell.settings.inUse') }}</span>
        <h2><span>{{ profile.name || t('shell.api.untitled') }}</span><Icon name="edit" :size="17" /></h2>
        <span class="meta">{{ providerInfo(profile.provider).name || t('shell.api.custom') }} · {{ profile.model || t('shell.api.noModel') }}</span>
        <span class="meta">{{ profile.apiKey && profile.model && profile.endpoint ? endpointHost(profile.endpoint) : t('shell.settings.incomplete') }}</span>
      </RouterLink>
      <div class="actions">
        <RouterLink :to="{ name: 'settings-api' }" class="cta">{{ t('shell.settings.manage') }}<Icon name="forward" :size="15" /></RouterLink>
        <button v-if="profiles.length > 1" type="button" class="cta" @click="picking = true">{{ t('shell.settings.switch') }}</button>
      </div>
      <ChoiceSheet v-model:open="picking" v-model="current" :title="t('shell.settings.switchTitle')" :options="options" />
    </template>
    <template v-else>
      <h2>{{ t('shell.settings.apiProfiles') }}</h2>
      <p>{{ t('shell.settings.setup') }}</p>
      <button type="button" class="cta" @click="add"><Icon name="plus" :size="16" />{{ t('shell.api.add') }}</button>
    </template>
  </section>
</template>

<style scoped>
@layer components {
  .profile {
    position: relative; display: flex; flex-direction: column; justify-content: center; align-items: start;
    min-height: clamp(160px, 44cqi, 226px); padding: clamp(16px, 5cqi, 28px);
    color: var(--banner-ink); text-shadow: 0 1px 4px var(--banner-shade); border-radius: var(--radius-card);
    box-shadow: var(--settings-shadow); border: 1px solid var(--settings-border);
    background: url('./art/moon.svg') right bottom / 54% auto no-repeat var(--banner-sky);
  }
  /* 縫線。 */
  .profile::after { content: ''; position: absolute; inset: 7px; border: 2px dashed var(--banner-stitch); border-radius: calc(var(--radius-card) - 7px); pointer-events: none; }
  .edit { display: grid; width: 53%; grid-template-columns: minmax(0, 1fr); color: inherit; text-decoration: none; gap: 2px; }
  .label, .meta, h2 span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .label, .meta { font-size: 13px; }
  h2 { display: flex; align-items: center; gap: 8px; font-size: clamp(22px, 6cqi, 30px); line-height: 1.4; font-weight: 600; }
  .edit h2 { font-size: 21px; }
  .edit svg { flex: none; }
  p { margin: 5px 0 20px; font-size: clamp(12px, 3.4cqi, 15px); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .cta {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 40px; padding: 0 17px;
    border-radius: var(--radius-pill); background: var(--banner-ink); color: var(--banner-shade);
    text-decoration: none; text-shadow: none; font-weight: 600; font-size: 14px;
  }
  @media (hover: hover) {
    .cta:hover { background: var(--settings-tint); }
    .edit:hover h2 { text-decoration: underline; }
  }
  @container (max-width: 355px) {
    .profile { padding: 18px; }
    p { max-width: 58%; }
    .cta { padding: 0 11px; font-size: 13px; }
  }
}
</style>
