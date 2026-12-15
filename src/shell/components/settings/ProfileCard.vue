<script setup lang="ts">
// 設置最上面：目前用哪一組 API 配置（名字、提供者、模型、網址）。點一下編輯；有兩組以上時右邊有「切換」。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { endpointHost, profiles, providerInfo, type ApiProfile } from '@/core/ai'
import { Icon } from '@/ui'

const props = defineProps<{ profile?: ApiProfile }>()
defineEmits<{ switch: [] }>()
const { t } = useI18n()
const to = computed(() => (props.profile ? { name: 'settings-api-edit', params: { id: props.profile.id } } : { name: 'settings-api' }))
</script>

<template>
  <section class="card" data-part="settings-profile">
    <RouterLink :to="to" class="main">
      <span class="ic" aria-hidden="true"><Icon name="sparkle" :size="24" /></span>
      <span class="text">
        <span class="kicker">{{ t('shell.settings.current') }}</span>
        <template v-if="profile">
          <span class="name"><span class="n">{{ profile.name }}</span><span class="tag">{{ providerInfo(profile.provider).name || t('shell.api.custom') }}</span></span>
          <span class="meta">{{ profile.model || t('shell.api.noModel') }} · {{ endpointHost(profile.endpoint) || t('shell.api.noEndpoint') }}</span>
        </template>
        <template v-else>
          <span class="name">{{ t('shell.settings.noProfile') }}</span>
          <span class="meta">{{ t('shell.api.setupHint') }}</span>
        </template>
      </span>
    </RouterLink>
    <button v-if="profiles.length > 1" type="button" class="switch" @click="$emit('switch')">{{ t('shell.settings.switch') }}</button>
  </section>
</template>

<style scoped>
@layer components {
  .card {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 16px; border-radius: 24px;
    border: 1px solid var(--glass-border); background: color-mix(in srgb, var(--glass-bg) 55%, #1e427059); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .ic {
    width: 48px; height: 48px; flex: none; border-radius: 15px; display: flex; align-items: center; justify-content: center;
    background: rgba(150, 222, 190, 0.24); border: 1px solid rgba(150, 222, 190, 0.5); color: rgb(150, 222, 190); text-shadow: none;
  }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .kicker { font-size: 11px; opacity: 0.75; }
  .main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .name { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 17px; line-height: 1.35; }
  .n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { flex: none; height: 20px; padding: 0 8px; border-radius: 10px; font-size: 10.5px; line-height: 20px; border: 1px solid var(--ghost-border); }
  .meta { font-size: 11.5px; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .switch { flex: none; height: 34px; padding: 0 16px; border-radius: 17px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); font-size: 13px; }
}
</style>
