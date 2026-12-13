<script setup lang="ts">
// 編輯一個條目：標題、觸發關鍵字、內容、一直帶入。
import { reactive, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, ToggleSwitch } from '@/ui'
import type { WorldEntry } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ entry?: WorldEntry }>()
const emit = defineEmits<{ save: [e: Omit<WorldEntry, 'id'> & { id?: string }]; remove: [id: string] }>()
const { t } = useI18n()
const form = reactive({ title: '', keys: '', content: '', always: false })
watch(open, (v) => {
  if (!v) return
  const e = props.entry
  Object.assign(form, { title: e?.title ?? '', keys: e?.keys.join('、') ?? '', content: e?.content ?? '', always: e?.always ?? false })
})
function save(): void {
  const keys = form.keys.split(/[,，、\s]+/).map((x) => x.trim()).filter(Boolean)
  emit('save', { id: props.entry?.id, title: form.title.trim() || keys[0] || t('worldbook.untitled'), keys, content: form.content, always: form.always, on: props.entry?.on ?? true })
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="entry ? t('worldbook.editEntry') : t('worldbook.newEntry')">
    <div class="form">
      <TextField v-model="form.title" :label="t('worldbook.fields.title')" />
      <TextField v-model="form.keys" :label="t('worldbook.fields.keys')" :placeholder="t('worldbook.keysPh')" />
      <TextField v-model="form.content" multiline :rows="5" :label="t('worldbook.fields.content')" />
      <div class="row"><span><b>{{ t('worldbook.fields.always') }}</b><small>{{ t('worldbook.alwaysHint') }}</small></span><ToggleSwitch v-model="form.always" :label="t('worldbook.fields.always')" /></div>
    </div>
    <template #actions>
      <div class="btns">
        <GlassButton v-if="entry" variant="ghost" @click="emit('remove', entry.id)">{{ t('worldbook.removeEntry') }}</GlassButton>
        <GlassButton block @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .row span { display: flex; flex-direction: column; font-size: 13px; }
  b { font-weight: var(--weight-regular); }
  small { font-size: 11px; opacity: 0.7; }
  .btns { display: flex; gap: 10px; }
}
</style>
