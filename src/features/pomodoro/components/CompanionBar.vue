<script setup lang="ts">
// 上方：兩個頭像中間夾著「一起專注的時間」。點頭像交換左右（切換角色和自己的位置）。
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'

interface Face { seed: number; assetId?: string }
defineProps<{ name: string; together: string; left: Face; right: Face }>()
const emit = defineEmits<{ swap: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="bar">
    <button type="button" class="av" :aria-label="t('pomodoro.swap')" @click="emit('swap')"><AvatarBlob v-bind="left" :size="54" shape="round" /></button>
    <div class="pill"><Icon name="heart" :size="14" /><span>{{ t('pomodoro.together', { name }) }} <b class="time">{{ together }}</b></span></div>
    <button type="button" class="av" :aria-label="t('pomodoro.swap')" @click="emit('swap')"><AvatarBlob v-bind="right" :size="54" shape="round" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .bar { margin-top: 12px; height: 60px; flex: none; display: flex; align-items: center; }
  .av { position: relative; z-index: 1; width: 58px; height: 58px; flex: none; border-radius: 50%; border: 2px solid rgb(var(--ink-rgb) / 0.8); box-shadow: 0 0 0 4px rgb(var(--ink-rgb) / 0.08), 0 0 16px var(--glass-border); display: flex; align-items: center; justify-content: center; }
  .pill {
    flex: 1; min-width: 0; height: 40px; margin: 0 -14px; padding: 0 22px; border-radius: 20px; display: flex; align-items: center; justify-content: center; gap: 6px;
    border: 1px solid var(--glass-border); background: var(--glass-bg); font-size: 12.5px; white-space: nowrap;
  }
  .time { color: var(--accent); font-weight: var(--weight-regular); }
}
</style>
