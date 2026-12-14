<script setup lang="ts">
// 桌面 App 圖示。編輯模式時不再是連結：點一下打開自訂外觀，左上角可以刪掉。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import { useItemLook } from '../composables/useItemLook'

const props = defineProps<{ label: string; icon: string; to: object; appId: string; editing?: boolean; selected?: boolean; index?: number }>()
defineEmits<{ pick: []; remove: [] }>()
const { t } = useI18n()
const look = useItemLook(() => props.appId)
const tilt = computed(() => ((props.index ?? 0) % 2 ? 'odd' : 'even'))
</script>

<template>
  <component
    :is="editing ? 'div' : 'RouterLink'" :to="editing ? undefined : to" class="app" data-part="app-icon" :data-app="appId"
    :data-home-key="appId" :data-state="selected ? 'selected' : editing ? 'editing' : undefined" :class="[editing && !selected && tilt]"
  >
    <component
      :is="editing ? 'button' : 'span'" :type="editing ? 'button' : undefined" class="tile" data-part="item-box"
      :class="{ custom: look.custom }" :style="look.vars" :aria-label="editing ? t('shell.edit.customize', { name: label }) : undefined"
      @click="editing && $emit('pick')"
    >
      <img v-if="look.img" :src="look.img" alt="" class="img" :class="look.fit" :style="{ opacity: look.imgOp }">
      <Icon v-else :name="icon as IconName" />
      <span v-if="editing && look.touched" class="dot" aria-hidden="true" />
    </component>
    <span v-if="look.label" data-part="app-label" class="label">{{ label }}</span>
    <button v-if="editing && !selected" type="button" class="minus" :aria-label="t('shell.edit.remove', { name: label })" @click="$emit('remove')">−</button>
  </component>
</template>

<style scoped>
@layer components {
  .app { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; text-decoration: none; font-size: 11px; font-weight: var(--weight-regular); line-height: 1.5; }
  .tile {
    position: relative; width: min(100%, var(--icon-size, 56px)); aspect-ratio: 1; border-radius: var(--it-radius, var(--radius-icon));
    display: flex; align-items: center; justify-content: center; color: var(--it-color, inherit);
    border: var(--it-bw, 1px) solid var(--it-bc, var(--glass-border)); background: var(--it-bg, var(--icon-bg)); box-shadow: var(--it-shadow, var(--icon-shadow));
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); transition: transform 0.15s ease;
  }
  .app:active .tile { transform: scale(0.94); }
  .img { border-radius: inherit; }
  .img.cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .img.center { width: 60%; height: 60%; object-fit: contain; }
  .label { font-size: 13px; text-shadow: 0 1px 4px #274869; max-width: min(100%, 76px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .even { animation: wiggle-a 0.5s ease-in-out infinite alternate; }
  .odd { animation: wiggle-b 0.5s ease-in-out infinite alternate; }
  [data-state='selected'] .tile { outline: 1.5px dashed rgba(232, 241, 242, 0.85); outline-offset: 5px; }
  .dot { position: absolute; right: -3px; top: -3px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); box-shadow: var(--accent-glow); }
  .minus {
    position: absolute; left: calc(50% - var(--icon-size, 56px) / 2 - 9px); top: -9px; width: 24px; height: 24px; border-radius: 50%;
    background: var(--pill-bg); color: var(--pill-text); font-size: 16px; line-height: 1; text-shadow: none; box-shadow: 0 0 10px rgba(160, 185, 255, 0.8);
    display: flex; align-items: center; justify-content: center;
  }
  @keyframes wiggle-a { from { transform: rotate(-1.6deg); } to { transform: rotate(1.2deg); } }
  @keyframes wiggle-b { from { transform: rotate(1.6deg); } to { transform: rotate(-1.2deg); } }
  @media (prefers-reduced-motion: reduce) {
    .even { animation: none; transform: rotate(-1.6deg); }
    .odd { animation: none; transform: rotate(1.6deg); }
  }
}
</style>
