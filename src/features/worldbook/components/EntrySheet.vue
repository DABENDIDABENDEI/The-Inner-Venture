<script setup lang="ts">
// 編輯一個條目：標題、觸發關鍵字、內容、常駐，插入位置與進階設定。設定一律經 entrySettings 補齊預設值。
import { computed, reactive, watch } from 'vue'
import { useI18n, joined } from '@/core/i18n'
import { badKey, entrySettings, splitKeys, type EntrySettings } from '@/core/prompt'
import { BottomSheet, GlassButton, TextField, ToggleSwitch, useDraft } from '@/ui'
import type { WorldEntry } from '../types'
import EntryAdvanced from './EntryAdvanced.vue'
import EntryPlacement from './EntryPlacement.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ entry?: WorldEntry }>()
const emit = defineEmits<{ save: [e: Omit<WorldEntry, 'id'> & { id?: string }]; remove: [id: string] }>()
const { t } = useI18n()
const form = reactive({ title: '', keys: '', secondary: '', content: '', always: false })
const settings = reactive<EntrySettings>(entrySettings())
const { dirty, mark } = useDraft(() => [form, settings])
watch(open, (v) => {
  if (!v) return
  const e = props.entry
  Object.assign(form, { title: e?.title ?? '', keys: joined(e?.keys ?? []), secondary: joined(e?.secondary ?? []), content: e?.content ?? '', always: e?.always ?? false })
  Object.assign(settings, entrySettings(e))
  mark()
})
const wrong = computed(() => badKey([...splitKeys(form.keys), ...splitKeys(form.secondary)]))
function save(): void {
  if (wrong.value) return
  const keys = splitKeys(form.keys)
  emit('save', {
    id: props.entry?.id, title: form.title.trim() || keys[0] || t('worldbook.untitled'), keys, content: form.content,
    always: form.always, on: props.entry?.on ?? true, ...entrySettings({ ...settings, secondary: splitKeys(form.secondary) }),
  })
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="entry ? t('worldbook.editEntry') : t('worldbook.newEntry')" :dirty="dirty" @save="save">
    <div class="form">
      <TextField v-model="form.title" :label="t('worldbook.fields.title')" />
      <TextField v-model="form.keys" :label="t('worldbook.fields.keys')" :placeholder="t('worldbook.keysPh')" />
      <TextField v-model="form.content" multiline :rows="5" :label="t('worldbook.fields.content')" />
      <div class="row"><span><b>{{ t('worldbook.fields.always') }}</b><small>{{ t('worldbook.alwaysHint') }}</small></span><ToggleSwitch v-model="form.always" :label="t('worldbook.fields.always')" /></div>
      <EntryPlacement v-model:position="settings.position" v-model:depth="settings.depth" class="section" />
      <EntryAdvanced
        v-model:secondary="form.secondary" v-model:logic="settings.logic"
        v-model:scan-depth="settings.scanDepth" v-model:role="settings.role" v-model:priority="settings.priority"
        v-model:probability="settings.probability" v-model:recursive="settings.recursive"
        v-model:cooldown="settings.cooldown" v-model:duration="settings.duration"
      />
    </div>
    <template #actions>
      <p v-if="wrong" class="wrong" role="alert">{{ t('worldbook.badRegex', { key: wrong }) }}</p>
      <div class="btns">
        <GlassButton v-if="entry" variant="ghost" @click="emit('remove', entry.id)">{{ t('worldbook.removeEntry') }}</GlassButton>
        <GlassButton block :disabled="!!wrong" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 14px; padding: 2px 0 8px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .row span { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
  b { font-weight: var(--weight-regular); }
  small { font-size: 11px; opacity: 0.7; }
  .wrong { margin: 0 4px 10px; font-size: 12px; line-height: 1.5; color: var(--danger); overflow-wrap: anywhere; }
  .section { margin-top: 6px; padding-top: 18px; border-top: 1px solid var(--hairline); }
  .btns { display: flex; gap: 10px; }
}
</style>
