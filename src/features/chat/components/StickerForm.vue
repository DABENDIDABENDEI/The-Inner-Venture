<script setup lang="ts">
// 只有一個輸入框的抽屜：貼上連結清單、新分組或改名。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField } from '@/ui'

export type StickerFormKind = 'import' | 'newPack' | 'renamePack'
const kind = defineModel<StickerFormKind | ''>({ required: true })
const props = defineProps<{ name: string }>()
const emit = defineEmits<{ done: [kind: StickerFormKind, text: string] }>()
const { t } = useI18n()
const open = computed({ get: () => !!kind.value, set: (v) => { if (!v) kind.value = '' } })
const text = ref('')
const start = (): string => (kind.value === 'renamePack' ? props.name : '')
watch(kind, () => { text.value = start() })
function done(): void {
  if (!kind.value || !text.value.trim()) return
  emit('done', kind.value, text.value.trim())
  kind.value = ''
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="kind ? t(`chat.sticker.${kind}`) : ''" :dirty="text !== start()" @save="done">
    <TextField v-if="kind === 'import'" v-model="text" multiline :rows="8" :label="t('chat.sticker.importLabel')" :placeholder="t('chat.sticker.importSample')" />
    <TextField v-else v-model="text" :label="t('chat.sticker.packName')" />
    <template #actions><GlassButton block :disabled="!text.trim()" data-act="sticker-done" @click="done">{{ t(kind === 'import' ? 'chat.sticker.importGo' : 'common.save') }}</GlassButton></template>
  </BottomSheet>
</template>
