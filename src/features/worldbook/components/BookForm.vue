<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import type { CharacterSummary, ChatSummary, Person } from '@/core/identity'
import { GlassCard, PeopleBar, TextField, UnsavedDialog, showToast, useDraft, useLeaveGuard, usePeople } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { designs, type BookDetails, type Cover } from '../types'
import BookCover from './BookCover.vue'

const props = defineProps<{ book: BookDetails; cards: CharacterSummary[]; chats: ChatSummary[]; done?: boolean }>()
const emit = defineEmits<{ save: [book: BookDetails] }>()
const busy = defineModel<boolean>('busy')
const { t } = useI18n()
const { binding, cover } = props.book
const name = ref(props.book.name)
const note = ref(props.book.note)
const design = ref(props.book.design)
const scope = ref(binding.kind)
const characterIds = ref(binding.kind === 'characters' ? [...binding.ids] : [])
const chatIds = ref(binding.kind === 'chats' ? [...binding.ids] : [])
const targets = computed({
  get: () => scope.value === 'characters' ? characterIds.value : chatIds.value,
  set: (v) => { if (scope.value === 'characters') characterIds.value = v; else chatIds.value = v },
})
const options = computed<Person[]>(() => scope.value === 'characters' ? props.cards : props.chats.map(({ id, name }) => ({ id, name, seed: 0 })))
const find = usePeople(() => options.value)
/** 多到要找的時候才出現搜尋。 */
const MANY = 8
const clearOnSwitch = (s: typeof scope.value): void => { scope.value = s; find.clear() }
const missing = computed(() => targets.value.filter((id) => !options.value.some((o) => o.id === id)))
const bound = computed(() => scope.value === 'characters' ? props.cards.filter((c) => characterIds.value.includes(c.id)) : [])
const mode = ref(cover.kind)
const imageId = ref(cover.kind === 'image' ? cover.imageId : undefined)
const representative = ref(cover.kind === 'character' ? cover.characterId : '')
const coverChoice = computed<Cover>(() => {
  if (mode.value === 'image') return { kind: 'image', imageId: imageId.value ?? '' }
  if (mode.value === 'character') {
    const id = representative.value
    if (scope.value === 'characters' && characterIds.value.includes(id)) return { kind: 'character', characterId: id }
    return { kind: 'builtin' }
  }
  return { kind: mode.value }
})
const preview = computed<BookDetails>(() => ({
  name: name.value, note: note.value, design: design.value, cover: coverChoice.value,
  binding: scope.value === 'global' ? { kind: 'global' } : { kind: scope.value, ids: [...targets.value] },
}))
const { dirty } = useDraft(() => preview.value)
const { asking, discard } = useLeaveGuard(() => dirty.value && !props.done)
function choose(kind: Cover['kind']) {
  if (kind === 'character' && !bound.value.some((c) => c.id === representative.value)) {
    representative.value = bound.value[0]?.id ?? ''
  }
  mode.value = kind
}
function save() {
  if (busy.value) return
  if (!name.value.trim()) return showToast(t('worldbook.needName'))
  if (mode.value === 'image' && !imageId.value) return showToast(t('worldbook.needImage'))
  emit('save', preview.value)
}
</script>

<template>
  <form id="book-form" class="editor" @submit.prevent="save">
    <div class="column">
      <GlassCard pad="clamp(16px, 3cqw, 24px)" class="group" radius="card">
        <TextField v-model="name" :label="t('worldbook.bookName')" />
        <TextField v-model="note" :label="t('worldbook.note')" />
      </GlassCard>
      <GlassCard pad="clamp(16px, 3cqw, 24px)" class="group" radius="card">
        <h2>{{ t('worldbook.scope') }}</h2>
        <div class="choices" role="group" :aria-label="t('worldbook.scope')">
          <button v-for="s in (['global', 'characters', 'chats'] as const)" :key="s" type="button" :aria-pressed="scope === s" @click="clearOnSwitch(s)">{{ t('worldbook.' + s) }}</button>
        </div>
        <template v-if="scope !== 'global'">
          <PeopleBar v-if="options.length > MANY" :find="find" class="find" />
          <div class="targets" :class="{ many: options.length > MANY }">
            <label v-for="o in find.shown" :key="o.id"><input v-model="targets" type="checkbox" :value="o.id" />{{ o.name }}</label>
            <label v-for="id in missing" :key="id"><input v-model="targets" type="checkbox" :value="id" />{{ t('worldbook.unavailable') }}</label>
          </div>
          <p v-if="!targets.length || missing.length">{{ t('worldbook.restricted') }}</p>
        </template>
        <p v-else>{{ t('worldbook.globalHint') }}</p>
      </GlassCard>
    </div>
    <GlassCard pad="clamp(16px, 3cqw, 24px)" class="group" radius="card">
      <div class="intro">
        <BookCover class="preview" :book="preview" :cards="cards" />
        <div><h2>{{ t('worldbook.cover') }}</h2><p v-if="coverChoice.kind === 'auto' || coverChoice.kind === 'character'">{{ t('worldbook.hints.' + coverChoice.kind) }}</p></div>
      </div>
      <div class="choices modes" role="group" :aria-label="t('worldbook.cover')">
        <button
          v-for="kind in (['auto', 'character', 'builtin', 'image'] as const)" :key="kind" type="button"
          :disabled="busy || (kind === 'character' && !bound.length)"
          :aria-pressed="coverChoice.kind === kind" @click="choose(kind)"
        >{{ t('worldbook.modes.' + kind) }}</button>
      </div>
      <div v-if="coverChoice.kind === 'character'" class="targets">
        <label v-for="c in bound" :key="c.id"><input v-model="representative" name="representative" type="radio" :value="c.id" />{{ c.name }}</label>
        <p v-if="!bound.some(c => c.id === representative)">{{ t('worldbook.unavailable') }}</p>
      </div>
      <ImagePicker v-show="mode === 'image'" v-model="imageId" v-model:busy="busy" :label="t('worldbook.chooseImage')" />
      <div v-if="coverChoice.kind === 'builtin'" class="designs">
        <button v-for="d in designs" :key="d" type="button" :aria-pressed="design === d" @click="design = d; mode = 'builtin'">
          <BookCover :design="d" />{{ t('worldbook.designs.' + d) }}
        </button>
      </div>
    </GlassCard>
    <div class="danger"><slot /></div>
    <UnsavedDialog v-model:open="asking" @save="save" @discard="discard" />
  </form>
</template>

<style scoped>
@layer features {
  .editor { display: grid; gap: 18px; align-items: start; max-width: 880px; margin: 4px auto 20px; }
  .column, .group { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .intro { display: flex; align-items: center; gap: 18px; }
  .intro .preview { width: clamp(63px, 12cqw, 90px); }
  h2 { font-size: 16px; font-weight: 500; letter-spacing: 1px; }
  p { font-size: 13px; line-height: 1.7; opacity: 0.9; }
  h2 + p { margin-top: 6px; }
  .choices, .designs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .modes { grid-template-columns: 1fr 1fr; }
  button, .targets label { padding: 6px; min-height: 42px; font-size: 13px; }
  button { border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); }
  button[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  button:disabled { opacity: 0.5; cursor: default; }
  .targets { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  .find { margin: 0; }
  .many { max-height: 280px; overflow-y: auto; overscroll-behavior: contain; }
  .targets label { display: flex; gap: 9px; align-items: center; cursor: pointer; }
  input { flex: none; width: 17px; height: 17px; cursor: pointer; }
  .designs button { border-radius: 16px; display: grid; gap: 8px; justify-items: center; padding: 10px 2px; }
  .danger { grid-column: 1 / -1; justify-self: center; }
  @media (hover: hover) {
    button:enabled:hover { border-color: currentColor; }
    .targets label:hover { text-decoration: underline; }
  }
  @container phone (min-width: 760px) {
    .editor { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
  }
}
</style>
