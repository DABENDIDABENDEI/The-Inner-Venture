<script setup lang="ts">
// 上方：兩個頭像中間夾著「一起專注的時間」。點他的頭像換人陪，點自己的交換左右。
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'

interface Face { seed: number; assetId?: string }
defineProps<{ name: string; together: string; him: Face; me: Face; swapped: boolean }>()
const emit = defineEmits<{ swap: []; pick: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="bar">
    <button type="button" class="av" data-role="companion" :style="{ order: swapped ? 1 : 3 }" :aria-label="t('pomodoro.changeWho')" @click="emit('pick')"><AvatarBlob v-bind="him" :size="54" shape="round" /></button>
    <div class="pill"><Icon name="heart" :size="14" /><span>{{ t('pomodoro.together', { name }) }} <b class="time">{{ together }}</b></span></div>
    <button type="button" class="av" :style="{ order: swapped ? 3 : 1 }" :aria-label="t('pomodoro.swap')" @click="emit('swap')"><AvatarBlob v-bind="me" :size="54" shape="round" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .bar { margin-top: 12px; height: 60px; flex: none; display: flex; align-items: center; }
  .av { position: relative; z-index: 1; width: 58px; height: 58px; flex: none; border-radius: 50%; border: 2px solid rgb(var(--ink-rgb) / 0.8); box-shadow: 0 0 0 4px rgb(var(--ink-rgb) / 0.08), 0 0 16px var(--glass-border); display: flex; align-items: center; justify-content: center; }
  .pill {
    order: 2;    flex: 1; min-width: 0; height: 40px; margin: 0 -14px; padding: 0 22px; border-radius: 20px; display: flex; align-items: center; justify-content: center; gap: 6px;
    border: 1px solid var(--glass-border); background: var(--glass-bg); font-size: 12.5px; white-space: nowrap;
  }
  .time { color: var(--accent); font-weight: var(--weight-regular); }
}
</style>
