<script setup lang="ts">
// 信封正面：寫著收件人、寄件人，貼郵票。地址用寄件人的筆跡。大小跟著外框。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { inkOn, penOf, type Sticker } from '@/core/paper'
import { useHand } from '@/ui'
import type { Envelope } from '../types'
import StampArt from './StampArt.vue'

const props = defineProps<{ from: string; to: string; writer: string; envelope: Envelope; stamp: Sticker; at?: number }>()
const { t } = useI18n()
const pen = computed(() => penOf(props.writer))
const lines = computed(() => ({ to: t('letters.envelope.to', { name: props.to }), from: t('letters.envelope.from', { name: props.from }) }))
const ink = useHand(() => [[pen.value.hand, lines.value.to + lines.value.from]])
</script>

<template>
  <span class="env" :data-ink="ink" :style="{ '--env': `var(--envelope-${envelope})`, fontFamily: `var(--hand-${pen.hand})`, color: `var(--ink-${inkOn('kraft', pen.ink)})` }">
    <StampArt class="st" :stamp="stamp" :at="at" />
    <span class="to">{{ lines.to }}</span>
    <span class="from">{{ lines.from }}</span>
  </span>
</template>

<style scoped>
@layer features {
  .env {
    position: relative; display: block; width: 100%; aspect-ratio: 1.6; container-type: inline-size; overflow: hidden; border-radius: 4px; text-shadow: none; text-align: start;
    background: linear-gradient(178deg, rgb(var(--book-gloss-rgb) / 0.28), transparent 34%), repeating-linear-gradient(93deg, rgb(var(--sheet-shade-rgb) / 0.025) 0 1px, transparent 1px 4px), var(--env);
    box-shadow: inset 0 0 0 1px rgb(var(--sheet-shade-rgb) / 0.08), 0 1px 2px rgb(var(--sheet-shade-rgb) / 0.2), 0 12px 22px -14px rgb(var(--sheet-shade-rgb) / 0.6);
  }
  .st { position: absolute; top: 6cqw; right: 6cqw; }
  .to { position: absolute; left: 26%; right: 10%; top: 53%; font-size: 9.5cqw; line-height: 1.25; }
  .from { position: absolute; left: 7%; right: 40%; bottom: 7%; font-size: 5.2cqw; line-height: 1.3; opacity: 0.8; }
  .to, .from { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
}
</style>
