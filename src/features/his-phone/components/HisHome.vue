<script setup lang="ts">
// 解鎖後的他的桌面：四個可以偷看的 app，還有一個「鎖回去」。
import { formatTime, useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon, type IconName } from '@/ui'
import type { HisAppId } from '../types'

const emit = defineEmits<{ lock: [] }>()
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
    <div class="bar"><span>{{ formatTime(new Date()) }}</span><span class="serif">{{ t('his-phone.whisper') }}</span></div>
    <div class="grid">
      <RouterLink v-for="a in APPS" :key="a.id" :to="featureRoute('his-phone', 'app', { id: a.id })" class="app" :data-app="a.id">
        <span class="tile"><Icon :name="a.icon" :size="26" :stroke-width="1.3" /></span>
        <span class="label">{{ t(`his-phone.apps.${a.id}`) }}</span>
      </RouterLink>
    </div>
    <button type="button" class="lock" @click="emit('lock')"><Icon name="shield" :size="16" />{{ t('his-phone.lockBack') }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .home { height: 100%; display: flex; flex-direction: column; padding: 18px 20px 22px; color: rgb(var(--his-ink-rgb)); }
  .bar { display: flex; justify-content: space-between; font-size: 12px; opacity: 0.9; }
  .bar .serif { font-size: 14px; }
  .grid { margin-top: 28px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px 8px; }
  .app { display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; text-decoration: none; }
  .tile {
    width: 58px; height: 58px; border-radius: 17px; display: flex; align-items: center; justify-content: center;
    background: rgb(var(--his-ink-rgb) / 0.16); border: 1px solid rgb(var(--his-ink-rgb) / 0.35); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  }
  .label { font-size: 11px; text-shadow: 0 0 6px rgb(var(--shadow-rgb) / 0.3); }
  .lock {
    margin: auto auto 0; height: 36px; padding: 0 18px; border-radius: 18px; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: inherit;
    background: rgb(var(--his-ink-rgb) / 0.14); border: 1px solid rgb(var(--his-ink-rgb) / 0.35);
  }
}
</style>
