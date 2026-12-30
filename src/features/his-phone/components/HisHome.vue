<script setup lang="ts">
// 解鎖後的他的桌面：四個 app（有新內容的亮一個點）、內容更新到什麼時候，還有一個「鎖回去」。
import { formatTime, useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon, type IconName } from '@/ui'
import { busy, failures } from '../logic/refresh'
import type { HisAppId, PhoneContents } from '../types'
import PhoneStatus from './PhoneStatus.vue'

defineProps<{ phone: PhoneContents }>()
const emit = defineEmits<{ lock: []; refresh: [] }>()
const { t } = useI18n()
const APPS: { id: HisAppId; icon: IconName }[] = [
  { id: 'memo', icon: 'edit' },
  { id: 'album', icon: 'photo' },
  { id: 'chats', icon: 'chat' },
  { id: 'browser', icon: 'globe' },
]
</script>

<template>
  <div class="home">
    <div class="bar"><span>{{ formatTime(new Date()) }}</span></div>
    <div class="grid">
      <RouterLink v-for="a in APPS" :key="a.id" :to="featureRoute('his-phone', 'app', { id: a.id })" class="app" :data-app="a.id">
        <span class="tile"><Icon :name="a.icon" :size="26" :stroke-width="1.3" /><i v-if="phone.fresh?.includes(a.id)" class="new" role="img" :aria-label="t('his-phone.fresh')" /></span>
        <span class="label">{{ t(`his-phone.apps.${a.id}`) }}</span>
      </RouterLink>
    </div>
    <PhoneStatus class="state" :busy="!!busy[phone.id]" :failure="failures[phone.id]" :made-at="phone.madeAt" @refresh="emit('refresh')" />
    <button type="button" class="lock" @click="emit('lock')"><Icon name="shield" :size="16" />{{ t('his-phone.lockBack') }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .home { height: 100%; display: flex; flex-direction: column; padding: 18px 20px 22px; color: rgb(var(--his-ink-rgb)); }
  .bar { display: flex; justify-content: space-between; font-size: 12px; opacity: 0.9; }
  .grid { margin-top: 28px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px 8px; }
  .app { display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; text-decoration: none; }
  .tile {
    position: relative; width: 58px; height: 58px; border-radius: 17px; display: flex; align-items: center; justify-content: center;
    background: rgb(var(--his-ink-rgb) / 0.16); border: 1px solid rgb(var(--his-ink-rgb) / 0.35); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  }
  .new { position: absolute; top: -3px; inset-inline-end: -3px; width: 12px; height: 12px; border-radius: 50%; background: var(--badge-bg); border: 2px solid rgb(var(--his-ink-rgb)); }
  .label { font-size: 11px; text-shadow: 0 0 6px rgb(var(--shadow-rgb) / 0.3); }
  .state { margin-top: auto; }
  .lock {
    margin: 10px auto 0; height: 36px; padding: 0 18px; border-radius: 18px; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: inherit;
    background: rgb(var(--his-ink-rgb) / 0.14); border: 1px solid rgb(var(--his-ink-rgb) / 0.35);
  }
}
</style>
