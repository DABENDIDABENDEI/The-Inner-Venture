<script setup lang="ts">
// 設置最上面：目前用哪一組 API 配置（名字、模型、網址），右邊「切換」。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { ApiProfile } from '../../data/settingsRepo'

defineProps<{ profile?: ApiProfile }>()
defineEmits<{ switch: [] }>()
const { t } = useI18n()
const host = (url: string): string => url.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
</script>

<template>
  <section class="card" data-part="settings-profile">
    <span class="ic" aria-hidden="true"><Icon name="sparkle" :size="24" /></span>
    <div class="text">
      <span class="kicker">{{ t('shell.settings.current') }}</span>
      <span class="name">{{ profile?.name ?? t('shell.settings.noProfile') }}</span>
      <span v-if="profile" class="meta">{{ profile.model }} · {{ host(profile.baseUrl) }}</span>
    </div>
    <button type="button" class="switch" @click="$emit('switch')">{{ t('shell.settings.switch') }}</button>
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
  .name { font-size: 17px; line-height: 1.35; }
  .meta { font-size: 11.5px; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .switch { flex: none; height: 34px; padding: 0 16px; border-radius: 17px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); font-size: 13px; }
}
</style>
