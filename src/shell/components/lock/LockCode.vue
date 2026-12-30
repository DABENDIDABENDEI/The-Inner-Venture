<script setup lang="ts">
// 輸入鎖屏密碼。連續輸錯要等一會兒；忘記了可以申請移除，一天後生效。
import { computed, ref } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { PassPad } from '@/ui'
import { askReset, clearCode, passcode, resetAt, tries, tryCode } from '../../composables/useLock'
import { useCodeEntry } from '../../lock/useCodeEntry'

const emit = defineEmits<{ done: []; back: [] }>()
const { t } = useI18n()
const forgot = ref(false)
const length = computed(() => passcode.value?.length ?? 4)
const { now, code, wrong, left, waiting, press } = useCodeEntry({
  length: () => length.value,
  check: async (typed) => { const ok = await tryCode(typed); if (ok) emit('done'); return ok },
})
const title = computed(() => waiting.value || t(wrong.value ? 'shell.lock.wrong' : 'shell.lock.enter'))
const due = computed(() => !!resetAt.value && now.value.getTime() >= resetAt.value)
function remove(): void {
  clearCode()
  emit('done')
}
</script>

<template>
  <div class="code" data-part="lock-code">
    <PassPad :code="code" :length="length" :title="title" :wrong="wrong" :disabled="!!left" @press="press">
      <p v-if="passcode?.hint && tries.n" class="hint">{{ t('shell.lock.hintIs', { hint: passcode.hint }) }}</p>
    </PassPad>
    <div v-if="forgot || resetAt" class="forgot">
      <template v-if="due"><p>{{ t('shell.lock.resetReady') }}</p><button type="button" data-act="remove-code" @click="remove">{{ t('shell.lock.resetNow') }}</button></template>
      <template v-else-if="resetAt"><p>{{ t('shell.lock.resetWait', { time: formatDateTime(new Date(resetAt)) }) }}</p><button type="button" @click="askReset(false)">{{ t('shell.lock.resetCancel') }}</button></template>
      <template v-else><p>{{ t('shell.lock.resetNote') }}</p><button type="button" data-act="ask-reset" @click="askReset(true)">{{ t('shell.lock.resetAsk') }}</button></template>
    </div>
    <div class="foot">
      <button v-if="!forgot && !resetAt" type="button" data-act="forgot" @click="forgot = true">{{ t('shell.lock.forgot') }}</button><span v-else />
      <button type="button" data-act="lock-back" @click="emit('back')">{{ t('common.cancel') }}</button>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .code { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: clamp(10px, 2.4cqh, 22px); overflow-y: auto; scrollbar-width: none; animation: in 0.25s ease-out; }
  .hint { margin: 0; max-width: 300px; font-size: 13px; line-height: 1.5; text-align: center; overflow-wrap: anywhere; }
  .forgot { max-width: 320px; display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12.5px; line-height: 1.6; text-align: center; }
  .forgot p { margin: 0; }
  .forgot button { min-height: 40px; padding: 0 14px; font-weight: 600; }
  .foot { width: min(100%, 320px); display: flex; justify-content: space-between; }
  .foot button { min-width: 72px; min-height: 44px; font-size: 14px; }
  @keyframes in { from { opacity: 0; transform: translateY(18px); } }
  @media (prefers-reduced-motion: reduce) { .code { animation: none; } }
}
</style>
