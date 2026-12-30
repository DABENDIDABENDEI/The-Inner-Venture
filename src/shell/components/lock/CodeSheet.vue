<script setup lang="ts">
// 設定、更改或移除鎖屏密碼。已經有密碼的，先輸入現在的；新密碼要輸入兩次。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, PassPad } from '@/ui'
import { passcode, setCode, tryCode } from '../../composables/useLock'
import { LENGTHS } from '../../lock/passcode'
import { useCodeEntry } from '../../lock/useCodeEntry'
import InlineChoice from '../settings/InlineChoice.vue'

/** set：設定或更改；ask：只確認現在的密碼（要關閉鎖屏或移除密碼時）。 */
const props = defineProps<{ mode: 'set' | 'ask' }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
const step = ref<'old' | 'new' | 'again'>('new')
const size = ref('4')
let first = ''
watch(open, (on) => {
  if (!on) return
  step.value = passcode.value ? 'old' : 'new'
  first = ''
}, { immediate: true })
const length = computed(() => (step.value === 'old' ? passcode.value?.length ?? 4 : Number(size.value)))
function finish(): boolean {
  open.value = false
  emit('done')
  return true
}
async function check(typed: string): Promise<boolean> {
  if (step.value === 'old') {
    if (!await tryCode(typed)) return false
    if (props.mode === 'ask') return finish()
    step.value = 'new'
  } else if (step.value === 'new') {
    first = typed
    step.value = 'again'
  } else if (typed === first) {
    await setCode(typed, passcode.value?.hint)
    return finish()
  } else {
    step.value = 'new'
    return false
  }
  return true
}
const { code, wrong, left, waiting, press } = useCodeEntry({ length: () => length.value, check, guarded: () => step.value === 'old' })
const title = computed(() => {
  if (waiting.value) return waiting.value
  if (wrong.value) return t(step.value === 'old' ? 'shell.lock.wrong' : 'shell.lock.differ')
  return t(`shell.lock.step.${step.value}`)
})
watch(size, () => { if (code.value) void press('del') })
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.lock.code')">
    <div class="in">
      <PassPad :code="code" :length="length" :title="title" :wrong="wrong" :disabled="!!left" @press="press">
        <InlineChoice v-if="step === 'new' && !code" v-model="size" :title="t('shell.lock.digits')" :options="LENGTHS.map((n) => ({ id: String(n), label: t('shell.lock.digit', { n }) }))" />
        <span v-else class="gap" />
      </PassPad>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .in { padding: 6px 0 18px; container-type: inline-size; }
  .in :deep([data-part='passpad']) { --key: 64px; }
  .gap { height: 42px; }
}
</style>
