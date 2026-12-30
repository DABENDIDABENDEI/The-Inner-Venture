<script setup lang="ts">
// 音樂的錯誤：說清楚原因，需要換來源或登入時給去設定的按鈕。
import { computed } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { ErrorState } from '@/ui'
import { MusicError } from '../types'
const props = defineProps<{ error: unknown }>()
defineEmits<{ retry: [] }>()
const { t } = useI18n()
const code = computed(() => (props.error instanceof MusicError ? props.error.code : 'data'))
const elsewhere = computed(() => ['server', 'limit', 'login', 'setup', 'risk'].includes(code.value))
</script>

<template>
  <div class="box">
    <ErrorState :text="t(`music.error.${code}`)" @retry="$emit('retry')" />
    <RouterLink v-if="elsewhere" :to="featureRoute('music', 'source')" class="go">{{ t('music.source.title') }}</RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .box { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .go { min-height: 44px; display: flex; align-items: center; padding: 0 16px; font-size: 13px; color: var(--accent); }
}
</style>
