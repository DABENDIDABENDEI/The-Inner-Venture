<script setup lang="ts">
// 通話記錄：聊了多久，或沒有接通。點一下看電話裡說了什麼。
import { computed } from 'vue'
import type { TalkCall } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { clockOf, Icon } from '@/ui'

const props = defineProps<{ call: TalkCall; mine: boolean }>()
const { t } = useI18n()
const text = computed(() => {
  const { state, seconds = 0, at } = props.call
  // 群通話多說有幾個人，自己也算。
  if (state === 'done') return props.call.who ? t('chat.call.groupLasted', { time: clockOf(seconds), n: props.call.who.length + 1 }) : t('chat.call.lasted', { time: clockOf(seconds) })
  if (props.call.who && props.mine) return t(`chat.call.overGroup.${state}`)
  const label = t(`chat.call.result.${props.mine ? 'mine' : 'his'}.${state}`)
  return at ? `${label} ${formatDateTime(new Date(at))}` : label
})
</script>

<template>
  <span class="call" :data-call="call.state"><Icon :name="call.state === 'done' ? 'call' : 'call-end'" :size="19" />{{ text }}</span>
</template>

<style scoped>
@layer features {
  .call { display: inline-flex; align-items: center; gap: 9px; font-variant-numeric: tabular-nums; }
  [data-call='missed'] :deep(svg) { color: var(--danger); }
}
</style>
