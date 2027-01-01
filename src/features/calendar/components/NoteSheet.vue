<script setup lang="ts">
// 寫這一天的日記。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, useDraft } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ note?: string }>()
const emit = defineEmits<{ save: [string] }>()
const { t } = useI18n()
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
  <BottomSheet v-model:open="open" :title="t('calendar.note.title')" :dirty="dirty" @save="save">
    <TextField v-model="text" multiline :rows="6" :label="t('calendar.note.label')" :placeholder="t('calendar.note.placeholder')" />
    <template #actions><GlassButton block :disabled="!dirty" @click="save">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>
