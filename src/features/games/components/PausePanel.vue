<script setup lang="ts">
// 暫停時蓋在棋盤上：棋藏起來，進度已經存好；可以繼續、看存檔、離開。
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon } from '@/ui'

defineProps<{ step: number }>()
const emit = defineEmits<{ resume: []; saves: []; leave: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="pause" role="dialog" :aria-label="t('games.pause.title')" data-part="pause">
    <Icon name="pause" :size="30" />
    <b>{{ t('games.pause.title') }}</b>
    <p>{{ t('games.pause.saved', { n: step }) }}</p>
    <GlassButton data-act="resume" @click="emit('resume')">{{ t('games.pause.resume') }}</GlassButton>
    <span class="two">
      <GlassButton variant="ghost" size="sm" @click="emit('saves')">{{ t('games.saves.title') }}</GlassButton>
      <GlassButton variant="ghost" size="sm" data-act="leave" @click="emit('leave')">{{ t('games.pause.leave') }}</GlassButton>
    </span>
  </div>
</template>

<style scoped>
@layer features {
  .pause {
    position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; border-radius: 14px; text-align: center;
    border: 1px solid var(--glass-border); background: var(--glass-solid); animation: in 0.18s ease;
  }
  b { font-size: 20px; font-weight: var(--weight-medium); letter-spacing: 2px; }
  p { margin-bottom: 8px; font-size: 13px; color: var(--text-soft); }
  .two { display: flex; gap: 10px; }
  @keyframes in { from { opacity: 0; } }
}
</style>
