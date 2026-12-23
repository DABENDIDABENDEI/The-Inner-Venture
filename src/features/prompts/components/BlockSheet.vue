<script setup lang="ts">
// 編輯一個區塊：名稱、身分、內容。點變數會插到游標的位置；最下面可以刪掉這一段。
import { nextTick, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, SegmentTabs, TextField } from '@/ui'
import type { BlockRole, PromptBlock } from '../types'
import { VARIABLES } from '../logic/blocks'

const open = defineModel<boolean>('open', { required: true })
const form = defineModel<PromptBlock>('form', { required: true })
defineProps<{ dirty: boolean; isNew: boolean }>()
const emit = defineEmits<{ save: []; remove: [] }>()
const { t } = useI18n()
const body = ref<HTMLElement>()
const roles = (['system', 'user', 'assistant'] as BlockRole[]).map((id) => ({ id, label: t(`prompts.roles.${id}`) }))

async function insert(name: string): Promise<void> {
  const area = body.value?.querySelector('textarea')
  const text = form.value.text
  const at = area?.selectionStart ?? text.length
  const end = area?.selectionEnd ?? at
  const token = `{{${name}}}`
  form.value.text = text.slice(0, at) + token + text.slice(end)
  await nextTick()
  area?.focus()
  area?.setSelectionRange(at + token.length, at + token.length)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="isNew ? t('prompts.newBlock') : form.title" :dirty="dirty" @save="emit('save')">
    <div ref="body" class="form">
      <TextField v-model="form.title" :label="t('prompts.fields.title')" />
      <div>
        <span class="hint">{{ t('prompts.fields.role') }}</span>
        <SegmentTabs v-model="form.role" :items="roles" :label="t('prompts.fields.role')" />
      </div>
      <TextField v-model="form.text" multiline :rows="6" :label="t('prompts.fields.text')" />
      <p class="hint">{{ t('prompts.varsHint') }}</p>
      <div class="vars">
        <button v-for="v in VARIABLES" :key="v" type="button" @click="insert(v)">{{ t(`prompts.vars.${v}`) }}</button>
      </div>
    </div>
    <template #actions>
      <div class="btns">
        <GlassButton v-if="!isNew" variant="ghost" @click="emit('remove')">{{ t('prompts.removeBlock') }}</GlassButton>
        <GlassButton block @click="emit('save')">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .hint { font-size: 12px; line-height: 1.6; color: var(--text-soft); }
  .vars { display: flex; flex-wrap: wrap; gap: 8px; }
  .vars button { min-height: 34px; padding: 4px 12px; font-size: 12.5px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); }
  .vars button:hover { border-color: currentColor; }
  .btns { display: flex; gap: 10px; }
}
</style>
