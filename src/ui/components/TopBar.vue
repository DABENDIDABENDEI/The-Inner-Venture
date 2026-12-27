<script setup lang="ts">
// 每個畫面最上面那一行：返回、標題、右邊的按鈕。高度和按鈕大小在 --bar-height、--bar-button。
// lead 是標題前面的小圖（聊天室的頭像），sub 是標題下面的小字；要能點或自己排版時用同名的 slot。
import { useI18n } from '@/core/i18n'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'
import HelpButton from './HelpButton.vue'

defineProps<{ title: string; sub?: string; backLabel?: string; helpKey?: string }>()
const emit = defineEmits<{ back: [] }>()
const { t } = useI18n()
</script>

<template>
  <header data-part="top-bar" class="bar">
    <GlassButton data-back variant="round" :aria-label="backLabel ?? t('common.back')" @click="emit('back')">
      <Icon name="back" />
    </GlassButton>
    <div class="mid">
      <slot name="lead" />
      <div class="words"><h1 class="title">{{ title }}</h1><div v-if="$slots.sub" class="sub own"><slot name="sub" /></div><p v-else-if="sub" class="sub" role="status">{{ sub }}</p></div>
      <HelpButton v-if="helpKey" :help-key="helpKey" :title="title" />
    </div>
    <div class="end">
      <slot name="end" />
    </div>
  </header>
</template>

<style scoped>
@layer components {
  .bar { --tap-size: var(--bar-button); height: var(--bar-height); margin-inline: -4px; padding-inline: 4px; flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  @container phone (min-width: 370px) {
    .bar:has(.end > .actions) { display: grid; grid-template-columns: 1fr minmax(0, auto) 1fr; }
  }
  .mid { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .words { min-width: 0; }
  .title { text-align: center; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .end :deep(a[data-part='button'][data-state='round']) {
    width: var(--tap-size); height: var(--tap-size); flex: none; border-radius: 50%;
    display: grid; place-items: center; color: inherit; text-decoration: none;
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline));
  }
  .sub { font-size: 11px; line-height: 1.2; opacity: 0.8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .own { overflow: visible; }
  .words:has(.sub) .title { text-align: start; font-size: 15px; line-height: 1.25; }
  /* 看起來小，手指按得到的範圍還是 44px 高。 */
  .bar :deep([data-part='button'][data-state='round']) { position: relative; }
  .bar :deep([data-part='button'][data-state='round'])::after { content: ''; position: absolute; inset: -7px -4px; border-radius: 0; }
  .bar :deep([data-state='round'] > svg) { width: 18px; height: 18px; }
  .end { min-width: var(--tap-size); display: flex; justify-content: flex-end; }
  /* 右邊有好幾個按鈕時照實際寬度算，標題太長才會自己縮，不會被蓋住。 */
  .end:has(> .actions) { min-width: max-content; }
}
</style>
