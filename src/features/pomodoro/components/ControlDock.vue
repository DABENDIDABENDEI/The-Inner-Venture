<script setup lang="ts">
// 底部控制列：白噪音／重來／暫停（大顆）／結束（記到今日計畫）／聊天＋未讀數。
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon } from '@/ui'

defineProps<{ running: boolean; noiseOn: boolean; unread: number }>()
const emit = defineEmits<{ noise: []; reset: []; toggle: []; chat: [] }>()
const { t } = useI18n()
</script>

<template>
  <nav class="dock" :aria-label="t('pomodoro.controls')">
    <button type="button" class="btn" :aria-label="t('pomodoro.whiteNoise')" :aria-pressed="noiseOn" :data-state="noiseOn ? 'on' : 'off'" @click="emit('noise')"><Icon name="headphones" /></button>
    <button type="button" class="btn" :aria-label="t('pomodoro.reset')" @click="emit('reset')"><Icon name="reset" /></button>
    <button type="button" class="main" :aria-label="t(running ? 'pomodoro.pause' : 'pomodoro.resume')" @click="emit('toggle')">
      <Icon :name="running ? 'pause' : 'play'" :size="26" :stroke-width="2.2" />
    </button>
    <RouterLink class="btn" :to="featureRoute('calendar', 'day')" :aria-label="t('pomodoro.finish')"><Icon name="timer" /></RouterLink>
    <button type="button" class="btn" :aria-label="t('pomodoro.chatOpen', { n: unread })" @click="emit('chat')">
      <Icon name="chat" /><span v-if="unread" class="badge" data-part="badge">{{ unread }}</span>
    </button>
  </nav>
</template>

<style scoped>
@layer features {
  .dock {
    margin-top: 12px; height: 64px; flex: none; padding: 0 10px; border-radius: 32px; display: flex; align-items: center; justify-content: space-between;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .btn { position: relative; width: 48px; height: 48px; flex: none; border-radius: 24px; display: flex; align-items: center; justify-content: center; color: inherit; }
  .btn[data-state='on'] { background: rgb(var(--rose-soft-rgb) / 0.2); color: var(--accent); box-shadow: 0 0 12px rgb(var(--rose-soft-rgb) / 0.5); }
  .main { width: 64px; height: 64px; margin-top: -18px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pill-bg); color: var(--pill-text); box-shadow: 0 0 0 6px rgb(var(--ink-rgb) / 0.08), 0 0 22px rgb(var(--ink-rgb) / 0.6); }
  .badge { position: absolute; right: 4px; top: 4px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--badge-bg); color: var(--badge-text); font-size: 10.5px; line-height: 18px; text-shadow: none; box-shadow: var(--badge-glow); }
}
</style>
