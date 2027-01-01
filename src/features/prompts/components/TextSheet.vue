<script setup lang="ts">
// 編輯一件事的提示詞：內容、可以插進去的變數、少了哪個會怎樣、改回原本的。
import { computed, ref, watch } from 'vue'
import type { PromptText } from '@/core/feature'
import { useI18n, joined } from '@/core/i18n'
import { currentText, isChanged, missingVars, originalText, saveText } from '@/core/wording'
import { BottomSheet, GlassButton, showToast, TextField, useDraft } from '@/ui'
import { useInsert } from '../composables/useInsert'

const item = defineModel<PromptText | undefined>('item', { required: true })
const { t } = useI18n()
const text = ref('')
const { dirty, mark } = useDraft(() => text.value)
const body = ref<HTMLElement>()
const insert = useInsert(body, () => text.value, (v) => { text.value = v })
const open = computed({ get: () => !!item.value, set: (v) => { if (!v) item.value = undefined } })
const argName = (name: string): string => t(`prompt.args.${name}`)
const missing = computed(() => (item.value ? joined(missingVars(item.value, text.value).map(argName)) : ''))
watch(item, (now) => {
  if (now) text.value = currentText(now)
  mark()
}, { immediate: true })

function save(): void {
  if (item.value) saveText(item.value, text.value)
  open.value = false
  showToast(t('prompts.saved'))
}
function restore(): void {
  if (!item.value) return
  saveText(item.value, '')
  text.value = originalText(item.value)
  mark()
  showToast(t('prompts.texts.restored'))
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="item && t(item.label)" :dirty="dirty" @save="save">
    <div ref="body" class="form">
      <TextField v-model="text" multiline :rows="9" :label="t('prompts.fields.text')" />
      <p v-if="missing" class="hint warn" role="status">{{ t('prompts.texts.missing', { names: missing }) }}</p>
      <template v-if="item?.vars?.length">
        <p class="hint">{{ t('prompts.texts.varsHint') }}</p>
        <div class="vars"><button v-for="v in item.vars" :key="v" type="button" @click="insert(`{${v}}`)">{{ argName(v) }}</button></div>
      </template>
    </div>
    <template #actions>
      <div class="btns">
        <GlassButton v-if="item && isChanged(item.key)" variant="ghost" @click="restore">{{ t('prompts.texts.restore') }}</GlassButton>
        <GlassButton block @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .warn { color: var(--danger); }
  .vars { display: flex; flex-wrap: wrap; gap: 8px; }
  .vars button { min-height: 36px; padding: 4px 12px; font-size: 12.5px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); }
  .vars button:hover { border-color: currentColor; }
  .btns { display: flex; gap: 10px; }
}
</style>
