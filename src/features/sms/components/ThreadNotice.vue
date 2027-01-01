<script setup lang="ts">
// 短信最下面的一條：回覆失敗、還沒等到回覆、還沒設定 API。一次只出現一種。
import { computed } from 'vue'
import { aiReady, failureLine } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { GlassButton } from '@/ui'
import type { Failure } from '../logic/engine'

const props = defineProps<{ failure?: Failure; unanswered: boolean }>()
const emit = defineEmits<{ again: [] }>()
const { t } = useI18n()
const kind = computed(() => {
  if (props.failure) return 'failed'
  if (props.unanswered) return 'waiting'
  return aiReady.value ? undefined : 'setup'
})
const toApi = computed(() => kind.value === 'setup' || props.failure === 'auth' || props.failure === 'http')
</script>

<template>
  <div v-if="kind" class="notice" :data-kind="kind" :role="kind === 'failed' ? 'alert' : undefined">
    <span v-if="failure">{{ t(`sms.failure.${failure}`) }}</span>
    <span v-if="failure && failureLine()" class="why">{{ failureLine() }}</span>
    <span v-else-if="kind === 'setup'">{{ t('sms.sample') }}</span>
    <GlassButton v-if="kind !== 'setup'" :variant="failure ? 'pill' : 'ghost'" size="sm" @click="emit('again')">{{ failure ? t('common.retry') : t('sms.letReply') }}</GlassButton>
    <RouterLink v-if="toApi" to="/settings/api">{{ t('sms.setup') }}</RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .notice { align-self: center; max-width: 92%; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 12px; padding: 6px 0; font-size: 12.5px; line-height: 1.6; text-align: center; }
  .why { width: 100%; font-size: 11.5px; color: var(--text-soft); overflow-wrap: anywhere; }
  a { color: inherit; min-height: 34px; display: inline-flex; align-items: center; }
}
</style>
