<script setup lang="ts">
// 還沒登入時，「我的音樂」上面的一排：點了直接登入。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const emit = defineEmits<{ open: [] }>()
const { t } = useI18n()
</script>

<template>
  <button type="button" class="card" data-act="login" @click="emit('open')">
    <span class="ic"><Icon name="scan" :size="20" /></span>
    <span class="text"><span>{{ t('music.library.account') }}</span><small>{{ t('music.library.accountHint') }}</small></span>
    <Icon name="forward" :size="16" />
  </button>
</template>

<style scoped>
@layer features {
  .card {
    width: 100%; min-height: 60px; margin-top: 10px; padding: 8px 14px; flex: none; display: flex; align-items: center; gap: 12px; color: inherit; text-align: start;
    border: 1px solid var(--glass-border); border-radius: 18px; background: var(--panel-bg);
  }
  .ic { width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--ghost-bg); color: var(--accent); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 14.5px; }
  small { font-size: 12px; color: var(--text-soft); }
}
</style>
