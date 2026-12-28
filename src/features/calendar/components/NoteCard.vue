<script setup lang="ts">
// 當天的日記：點了編輯。角色的日記只能看。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, Icon, TextField, useDraft } from '@/ui'

const props = defineProps<{ note?: string; editable: boolean }>()
const emit = defineEmits<{ save: [string] }>()
const { t } = useI18n()
const open = ref(false)
const text = ref('')
const { dirty, mark } = useDraft(() => text.value)
watch(open, () => {
  text.value = props.note ?? ''
  mark()
}, { immediate: true })
function save(): void {
  emit('save', text.value)
  open.value = false
}
</script>

<template>
  <component :is="editable ? 'button' : 'div'" :type="editable ? 'button' : undefined" class="note" data-part="day-note" @click="editable && (open = true)">
    <span class="text" :data-state="note ? undefined : 'empty'">{{ note ?? t(editable ? 'calendar.note.placeholder' : 'calendar.month.noNote') }}</span>
    <Icon v-if="editable" name="edit" :size="16" />
  </component>
  <BottomSheet v-model:open="open" :title="t('calendar.note.title')" :dirty="dirty" @save="save">
    <TextField v-model="text" multiline :rows="6" :label="t('calendar.note.label')" :placeholder="t('calendar.note.placeholder')" />
    <template #actions><GlassButton block :disabled="!dirty" @click="save">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .note {
    width: 100%; min-height: 48px; padding: 10px 14px; border-radius: 16px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit;
    background: rgb(var(--ink-rgb) / 0.07); border: 1px solid rgb(var(--ink-rgb) / 0.18);
  }
  .text { flex: 1; min-width: 0; font-family: var(--font-serif); font-style: italic; font-size: 13.5px; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
  .text[data-state='empty'] { font-family: inherit; font-style: normal; opacity: 0.7; }
}
</style>
