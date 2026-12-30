<script setup lang="ts">
// 內容更新到什麼時候：正在更新、更新失敗、還沒設定 API、上次更新的時間，一次只說一件。
import { computed } from 'vue'
import { aiReady, type AiErrorKind } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { TypingDots } from '@/ui'
import { useWhen } from '../composables/useWhen'

const props = defineProps<{ busy: boolean; failure?: AiErrorKind; madeAt?: number }>()
const emit = defineEmits<{ refresh: [] }>()
const { t } = useI18n()
const when = useWhen()
const kind = computed(() => {
  if (props.busy) return 'busy'
  if (!aiReady.value) return 'setup'
  if (props.failure) return 'failed'
  return props.madeAt ? 'done' : 'none'
})
const toApi = computed(() => kind.value === 'setup' || (kind.value === 'failed' && ['auth', 'http', 'length'].includes(props.failure!)))
</script>

<template>
  <div class="status" data-part="phone-status" :data-kind="kind" role="status">
    <template v-if="kind === 'busy'"><span>{{ t('his-phone.updating') }}</span><TypingDots :label="t('his-phone.updating')" /></template>
    <span v-else-if="kind === 'setup'">{{ t('his-phone.needApi') }}</span>
    <span v-else-if="kind === 'failed'">{{ t(`his-phone.failure.${failure}`) }}</span>
    <span v-else-if="kind === 'done'">{{ t('his-phone.updated', { time: when(madeAt) }) }}</span>
    <button v-if="kind === 'failed' || kind === 'none'" type="button" class="act" data-act="refresh" @click="emit('refresh')">{{ kind === 'failed' ? t('common.retry') : t('his-phone.update') }}</button>
    <RouterLink v-if="toApi" to="/settings/api" class="act">{{ t('his-phone.setup') }}</RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .status { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px 12px; min-height: 32px; font-size: 12.5px; line-height: 1.6; text-align: center; }
  .act { min-height: 32px; padding: 0 4px; display: inline-flex; align-items: center; font-size: inherit; color: inherit; text-decoration: underline; text-underline-offset: 3px; }
}
</style>
