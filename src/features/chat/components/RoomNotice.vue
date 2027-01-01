<script setup lang="ts">
// 聊天記錄最下面的一條：回覆失敗、還沒設定 API、輪到他說話、換一句開場白。一次只出現一種。
import { computed, ref } from 'vue'
import { failureLine } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { GlassButton, ModelSheet } from '@/ui'
import type { Failure } from '../logic/engine'

const props = defineProps<{ failure?: Failure; ready: boolean; waiting: boolean; swappable: boolean }>()
const emit = defineEmits<{ again: []; swap: [] }>()
const { t } = useI18n()
const picking = ref(false)
/** 換了模型可能就好的那幾種。 */
const swapModel = computed(() => !!props.failure && props.failure !== 'network')
const kind = computed(() => {
  if (props.failure) return 'failed'
  if (props.waiting) return 'waiting'
  if (props.swappable) return 'swap'
  return props.ready ? undefined : 'setup'
})
</script>

<template>
  <div v-if="kind" class="notice" :data-kind="kind" :role="kind === 'failed' ? 'alert' : undefined">
    <span v-if="failure">{{ t(`chat.failure.${failure}`) }}</span>
    <span v-if="failure && failureLine()" class="why">{{ failureLine() }}</span>
    <span v-else-if="kind === 'setup'">{{ t('chat.sample') }}</span>
    <div class="btns">
      <GlassButton v-if="kind === 'failed'" size="sm" @click="emit('again')">{{ t('common.retry') }}</GlassButton>
      <GlassButton v-if="swapModel" variant="ghost" size="sm" data-act="swap-model" @click="picking = true">{{ t('common.model.title') }}</GlassButton>
      <GlassButton v-if="kind === 'waiting'" variant="ghost" size="sm" @click="emit('again')">{{ t('chat.letReply') }}</GlassButton>
      <GlassButton v-if="kind === 'swap'" variant="ghost" size="sm" @click="emit('swap')">{{ t('chat.swap') }}</GlassButton>
      <RouterLink v-if="kind === 'setup' || failure === 'auth'" to="/settings/api">{{ t('chat.setup') }}</RouterLink>
    </div>
    <ModelSheet v-model:open="picking" @pick="emit('again')" />
  </div>
</template>

<style scoped>
@layer features {
  .notice { align-self: center; max-width: 92%; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 12px; padding: 6px 0; font-size: 12.5px; line-height: 1.6; text-align: center; }
  .why { width: 100%; font-size: 11.5px; color: var(--text-soft); overflow-wrap: anywhere; }
  .btns { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; }
  a { color: inherit; min-height: 34px; display: inline-flex; align-items: center; }
}
</style>
