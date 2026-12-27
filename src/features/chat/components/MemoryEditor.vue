<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import type { MemoryItem } from '@/core/prompt'
import { newId } from '@/core/storage'
import { BottomSheet, GlassButton, TextField } from '@/ui'
import { fromText, suggested } from '../logic/memoryItems'

export type EditMode = 'add' | 'edit' | 'batch' | 'review' | 'merge' | 'modify'
const props = defineProps<{ mode: EditMode; items: MemoryItem[]; targets: MemoryItem[] }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ save: [items: MemoryItem[]]; remove: [] }>()
const { t } = useI18n()
const text = ref('')
const category = ref('')
const keys = ref('')
const retag = ref(false)
const retune = ref(false)
const original = ref('')
const state = computed(() => JSON.stringify([text.value, category.value, keys.value, retag.value, retune.value]))
const many = computed(() => props.mode === 'batch' || props.mode === 'review')
const valid = computed(() => props.mode === 'modify' ? retag.value || retune.value : !!text.value.trim() || props.mode === 'batch')
watch(open, value => {
  if (!value) return
  const group = props.targets
  const first = group[0]
  const merge = props.mode === 'merge'
  text.value = merge ? [...new Set(group.map(i => i.text))].join(' ') : group.map(i => i.text).join('\n')
  category.value = props.mode === 'modify' ? '' : first?.category ?? ''
  keys.value = props.mode === 'modify' ? '' : [...new Set(group.flatMap(i => i.keywords ?? []))].join(', ')
  retag.value = retune.value = false
  original.value = state.value
})
function result(): MemoryItem[] {
  const { items, targets, mode } = props
  if (mode === 'batch') return fromText(text.value, items, 'me')
  if (mode === 'review') return [...suggested(text.value, items), ...items]
  const ids = new Set(targets.map(i => i.id))
  const keywords = keys.value.split(/[,，、\n]/).map(word => word.trim()).filter(Boolean)
  const tag = category.value.trim()
  if (mode === 'modify') return items.map(i => ids.has(i.id) ? {
    ...i, category: retag.value ? tag : i.category, keywords: retune.value ? keywords : i.keywords,
  } : i)
  const fields = { text: text.value.trim().replace(/[\r\n]+/g, ' '), category: tag, keywords }
  if (mode === 'edit') return items.map(i => ids.has(i.id) ? { ...i, ...fields } : i)
  const merged = mode === 'merge'
  const next: MemoryItem = { ...fields, id: newId(), at: Date.now(), by: merged ? 'merged' : 'me' }
  if (merged) next.sources = targets.flatMap(i => [i, ...(i.sources ?? [])]).map(({ sources: _sources, ...source }) => source)
  return [next, ...items.filter(i => !ids.has(i.id))]
}
function save(): void {
  if (!valid.value) return
  emit('save', result())
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.memory.' + mode)" :dirty="valid && original !== state" @save="save">
    <div class="form">
      <p v-if="mode === 'merge'">{{ t('chat.memory.compare') }}</p>
      <details v-if="mode === 'merge' || targets[0]?.sources?.length && mode === 'edit'" :open="mode === 'merge'">
        <summary>{{ t('chat.memory.previous') }}</summary>
        <p v-for="item in mode === 'merge' ? targets : targets[0]?.sources" :key="item.id">
          {{ item.text }} · {{ t('chat.memory.' + (item.by ?? 'unknown')) }} <time v-if="item.at">{{ formatDateTime(new Date(item.at)) }}</time>
        </p>
      </details>
      <p v-if="mode === 'batch'">{{ t('chat.memory.batchHint') }}</p>
      <TextField v-if="mode !== 'modify'" v-model="text" multiline :rows="many ? 9 : 3" :label="t(many ? 'chat.memory.label' : 'chat.memory.title')" />
      <template v-if="!many">
        <label v-if="mode === 'modify'"><input v-model="retag" type="checkbox" />{{ t('chat.memory.retag') }}</label>
        <TextField v-if="mode !== 'modify' || retag" v-model="category" :label="t('chat.memory.category')" />
        <label v-if="mode === 'modify'"><input v-model="retune" type="checkbox" />{{ t('chat.memory.retune') }}</label>
        <template v-if="mode !== 'modify' || retune">
          <TextField v-model="keys" :label="t('chat.memory.keywords')" />
          <p>{{ t('chat.memory.hint') }}</p>
        </template>
      </template>
    </div>
    <template #actions>
      <div class="actions">
        <button v-if="mode === 'edit'" type="button" class="danger" @click="$emit('remove')">{{ t('chat.memory.delete') }}</button>
        <GlassButton data-memory-save :disabled="!valid" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  p { font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; color: var(--text-soft); }
  label, summary, .actions { display: flex; gap: 10px; align-items: center; min-height: 44px; }
  .actions { justify-content: flex-end; }
  .actions button { min-height: 44px; min-width: 72px; }
  .danger { color: var(--danger); margin-right: auto; }
}
</style>
