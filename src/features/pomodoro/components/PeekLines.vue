<script setup lang="ts">
// 他的最新三句話浮在下方，點一下打開聊天。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { PomoChatLine } from '../types'

defineProps<{ lines: PomoChatLine[]; seed: number; unread: number }>()
const emit = defineEmits<{ open: [] }>()
const { t } = useI18n()
</script>

<template>
  <button type="button" class="peek" :aria-label="t('pomodoro.peekOpen', { n: unread })" @click="emit('open')">
    <span v-for="(line, i) in lines" :key="line.id" class="line">
      <AvatarBlob :seed="seed" :size="34" shape="round" :style="{ visibility: i === 0 ? 'visible' : 'hidden' }" />
      <span class="bubble" data-part="bubble" data-role="char">{{ line.text }}</span>
      <span class="time">{{ line.time }}</span>
    </span>
  </button>
</template>

<style scoped>
@layer features {
  .peek { margin-top: 12px; flex: 1; min-height: 92px; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; text-align: left; overflow: hidden;
    /* 只露出最新幾句，上緣淡出，被切到的舊訊息不會出現半截。 */
    -webkit-mask-image: linear-gradient(transparent, #000 28px); mask-image: linear-gradient(transparent, #000 28px); }
  .line { display: flex; align-items: center; gap: 8px; }
  .bubble { max-width: 230px; padding: 7px 14px; border-radius: 16px 16px 16px 4px; border: 1px solid var(--bubble-border); background: var(--bubble-bg); box-shadow: var(--bubble-glow); font-size: 13px; line-height: 1.5; }
  @container phone (min-width: 1000px) { .bubble { max-width: 340px; } }
  .time { font-size: 10.5px; opacity: 0.65; }
}
</style>
