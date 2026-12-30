<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { formatDateTime, useI18n } from '@/core/i18n'
import type { MemoryItem } from '@/core/prompt'
import { BottomSheet, ChoiceSheet, Icon, ModalDialog, showToast } from '@/ui'
import { MEMORY_EVERY } from '../logic/autoMemory'
import { duplicates, suggested } from '../logic/memoryItems'
import MemoryEditor, { type EditMode } from './MemoryEditor.vue'
import PromptLink from './PromptLink.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ chatId: string; items: MemoryItem[]; every: number; thinking: boolean; organize: () => Promise<string | undefined> }>()
const emit = defineEmits<{ change: [items: MemoryItem[]]; every: [n: number] }>()
const { t } = useI18n()
const query = ref('')
const category = ref('')
const month = ref('')
const author = ref('')
const kind = ref('all')
const choosing = ref(false)
const selected = ref(new Set<string>())
const mode = ref<EditMode>('add')
const editing = ref(false)
const confirming = ref(false)
const targets = shallowRef<MemoryItem[]>([])
const timing = ref(false)
const everyText = (n: number): string => (n ? t('chat.memory.everyN', { n }) : t('chat.memory.never'))
const undo = shallowRef<MemoryItem[]>()
const candidates = shallowRef<MemoryItem[]>([])
const chosen = computed(() => props.items.filter(i => selected.value.has(i.id)))
const categories = computed(() => [...new Set(props.items.map(i => i.category).filter(Boolean))])
const months = computed(() => [...new Set(props.items.map(monthOf).filter(Boolean))].sort().reverse())
const fixed = computed(() => props.items.filter(i => !i.keywords?.length).length)
const tabs = computed(() => ({ all: props.items.length, every: fixed.value, related: props.items.length - fixed.value }))

function monthOf(item: MemoryItem): string {
  if (!item.at) return ''
  const d = new Date(item.at)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
}
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.items.filter(i =>
    (!q || [i.text, i.category, ...i.keywords ?? []].join(' ').toLowerCase().includes(q)) &&
    (!month.value || monthOf(i) === month.value) && (!author.value || (i.by ?? 'unknown') === author.value) &&
    (!category.value || category.value === i.category) &&
    (kind.value === 'all' || (i.keywords?.length ? 'related' : 'every') === kind.value))
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
})
function reset(): void {
  query.value = category.value = month.value = author.value = ''
  kind.value = 'all'
  choosing.value = false
  selected.value.clear()
}
watch(open, reset)
watch(editing, value => {
  if (!value && mode.value === 'review') candidates.value = []
})
function edit(action: EditMode, items: MemoryItem[] = []): void {
  mode.value = action
  targets.value = items
  editing.value = true
}
function select(item: MemoryItem): void {
  if (!choosing.value) return edit('edit', [item])
  if (selected.value.has(item.id)) selected.value.delete(item.id)
  else selected.value.add(item.id)
}
function save(next: MemoryItem[]): void {
  undo.value = props.items
  emit('change', next)
  editing.value = false
  reset()
}
function remove(): void {
  const ids = new Set(targets.value.map(i => i.id))
  save(props.items.filter(i => !ids.has(i.id)))
}
function findDuplicates(): void {
  const group = duplicates(props.items)
  if (group.length) edit('merge', group)
  else showToast(t('chat.memory.none'))
}
async function review(): Promise<void> {
  if (!candidates.value.length) {
    const result = await props.organize()
    if (result === undefined) return
    candidates.value = suggested(result, props.items)
  }
  if (!candidates.value.length) showToast(t('chat.memory.noNew'))
  else if (open.value && !editing.value && !choosing.value && !confirming.value) edit('review', candidates.value)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.memory.title')">
    <div class="library">
      <button type="button" class="tools auto" data-set="auto-memory" @click="timing = true"><span>{{ t('chat.memory.autoTitle') }}</span><span class="value">{{ everyText(every) }}<Icon name="forward" :size="16" /></span></button>
      <div class="filters">
        <div v-if="items.length" class="tools">
          <input v-model="query" type="search" :placeholder="t('chat.memory.search')" :aria-label="t('chat.memory.search')" />
          <button type="button" @click="choosing = !choosing; selected.clear()">{{ t(choosing ? 'common.cancel' : 'chat.memory.select') }}</button>
        </div>
        <div v-if="items.length" class="tools tabs">
          <button v-for="(n, key) in tabs" :key="key" type="button" :aria-pressed="kind === key" @click="kind = key">{{ t('chat.memory.' + key) }} {{ n }}</button>
        </div>
        <div v-if="items.length" class="tools">
          <select v-model="category" :aria-label="t('chat.memory.category')"><option value="">{{ t('chat.memory.category') }}</option><option v-for="name in categories" :key="name">{{ name }}</option></select>
          <select v-model="author" :aria-label="t('chat.memory.author')"><option value="">{{ t('chat.memory.author') }}</option><option v-for="by in ['him', 'me', 'merged', 'unknown']" :key="by" :value="by">{{ t('chat.memory.' + by) }}</option></select>
          <select v-model="month" :aria-label="t('chat.memory.date')"><option value="">{{ t('chat.memory.date') }}</option><option v-for="m in months" :key="m">{{ m }}</option></select>
        </div>
        <div v-if="choosing" class="tools">
          <button type="button" @click="shown.forEach(i => selected.add(i.id))">{{ t('chat.memory.choose') }}</button>
          <span>{{ t('chat.settings.count', { n: selected.size }) }}</span>
        </div>
      </div>
      <p v-if="!items.length">{{ t('chat.memory.empty') }}</p>
      <p v-else-if="!shown.length">{{ t('chat.memory.noMatch') }}</p>
      <button v-for="item in shown" :key="item.id" type="button" class="entry" :aria-pressed="choosing ? selected.has(item.id) : undefined" @click="select(item)">
        <Icon v-if="choosing" :name="selected.has(item.id) ? 'check' : 'plus'" :size="18" />
        <span>{{ item.text }}
          <small>
            <Icon :name="item.keywords?.length ? 'chat' : 'pin'" :size="14" />
            {{ t(item.keywords?.length ? 'chat.memory.related' : 'chat.memory.every') }} · {{ t('chat.memory.' + (item.by ?? 'unknown')) }}
            <template v-if="item.at"> · {{ formatDateTime(new Date(item.at)) }}</template>
            <template v-if="item.category"> · {{ item.category }}</template>
          </small>
        </span>
      </button>
    </div>
    <template #actions>
      <div v-if="choosing" class="tools">
        <button type="button" :disabled="!chosen.length" @click="edit('modify', chosen)">{{ t('chat.memory.modify') }}</button>
        <button type="button" :disabled="chosen.length < 2" @click="edit('merge', chosen)">{{ t('chat.memory.merge') }}</button>
        <button type="button" class="danger" :disabled="!chosen.length" @click="targets = chosen; confirming = true">{{ t('chat.memory.delete') }}</button>
      </div>
      <template v-else>
        <div class="tools">
          <PromptLink text="chat.memory.system" :chat-id="chatId" />
          <button type="button" data-batch @click="edit('batch', items)">{{ t('chat.memory.batch') }}</button>
          <button v-if="undo" type="button" @click="emit('change', undo); undo = undefined; reset()">{{ t('chat.memory.undo') }}</button>
        </div>
        <div class="tools">
          <button v-if="items.length" type="button" @click="findDuplicates">{{ t('chat.memory.same') }}</button>
          <button v-if="aiReady" data-organize type="button" :disabled="thinking" @click="review">{{ t(thinking ? 'chat.memory.working' : candidates.length ? 'chat.memory.review' : 'chat.memory.run') }}</button>
          <RouterLink v-else to="/settings/api">{{ t('chat.setup') }}</RouterLink>
          <button type="button" class="add" @click="edit('add')">{{ t('chat.memory.add') }}</button>
        </div>
      </template>
    </template>
  </BottomSheet>
  <ChoiceSheet v-model:open="timing" :model-value="String(every)" :title="t('chat.memory.autoTitle')" :hint="t('chat.memory.autoHint')" :options="MEMORY_EVERY.map((n) => ({ id: String(n), label: everyText(n) }))" @update:model-value="$emit('every', Number($event))" />
  <MemoryEditor v-model:open="editing" :mode="mode" :targets="targets" :items="items" @save="save" @remove="confirming = true" />
  <ModalDialog v-model:open="confirming" :title="t('chat.memory.confirm', { n: targets.length })" danger @confirm="remove" />
</template>

<style scoped>
@layer features {
  .filters { position: sticky; top: 0; padding-top: 10px; background: var(--glass-solid); z-index: 1; }
  .tools { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 14px; }
  .tools button, input, select, a { min-height: 44px; min-width: 44px; }
  input, select { flex: 1; width: 0; background: transparent; color: inherit; font: inherit; border: none; }
  option { color: var(--text); background: var(--glass-solid); }
  input { border-radius: 12px; padding: 0 10px; background: var(--hairline); font-size: 16px; }
  .auto { width: 100%; min-height: 48px; font-size: 15px; border-bottom: 1px solid var(--hairline); }
  .value { display: flex; align-items: center; gap: 4px; color: var(--text-soft); }
  .tabs { border-bottom: 1px solid var(--hairline); }
  .tabs button { color: var(--text-soft); border-bottom: 2px solid transparent; }
  .tabs button[aria-pressed=true] { color: var(--text); border-color: var(--accent); }
  .entry { width: 100%; padding: 12px 0; text-align: start; display: flex; align-items: center; gap: 8px; font-size: 16px; line-height: 1.6; border-bottom: 1px solid var(--hairline); overflow-wrap: anywhere; }
  small, p, a { display: block; font-size: 13px; color: var(--text-soft); line-height: 1.65; }
  small { margin-top: 4px; }
  small svg { display: inline-block; }
  p { margin: 18px 0; }
  a { display: flex; align-items: center; }
  svg { vertical-align: middle; flex: none; }
  .entry[aria-pressed=true], .add { background: var(--hairline); border-radius: 10px; }
  .tools .add { padding: 0 12px; flex: none; }
  button:disabled { opacity: 0.45; }
  .danger { color: var(--danger); }
  @container phone (max-height: 560px) { .filters { position: static; } }
}
</style>
