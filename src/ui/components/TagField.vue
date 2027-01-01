<script setup lang="ts">
// 標籤輸入：打完按換行或逗號就變成一個標籤，用過的標籤列在下面直接點。
import { computed, ref, useId, watch } from 'vue'
import { MOST_TAGS, splitTags } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import Icon from './Icon.vue'

const model = defineModel<string[]>({ required: true })
const props = withDefaults(defineProps<{ label: string; known?: string[] }>(), { known: () => [] })
const { t } = useI18n()
const id = useId()
const text = ref('')
const rest = computed(() => props.known.filter((x) => !model.value.includes(x)))
function add(words: string[]): void { model.value = [...new Set([...model.value, ...words])].slice(0, MOST_TAGS) }
const drop = (tag: string): void => { model.value = model.value.filter((x) => x !== tag) }
function flush(): void {
  add(splitTags(text.value))
  text.value = ''
}
// 打到逗號就收下；注音、拼音還沒選字的時候 v-model 不會更新，不會切到一半的字。
watch(text, (v) => { if (/[,，、;；]/.test(v)) flush() })
function onKey(e: KeyboardEvent): void {
  if (e.isComposing) return
  if (e.key === 'Enter') { e.preventDefault(); flush() } else if (e.key === 'Backspace' && !text.value) model.value = model.value.slice(0, -1)
}
</script>

<template>
  <div class="field" data-part="tag-field">
    <label :for="id" class="label">{{ label }}</label>
    <div class="box">
      <button v-for="x in model" :key="x" type="button" class="tag" :aria-label="t('common.find.dropTag', { tag: x })" @click="drop(x)">{{ x }}<Icon name="close" :size="12" /></button>
      <input v-if="model.length < MOST_TAGS" :id="id" v-model="text" enterkeyhint="done" :placeholder="model.length ? '' : t('common.find.tagHint')" @keydown="onKey" @blur="flush">
    </div>
    <div v-if="rest.length && model.length < MOST_TAGS" class="known" role="group" :aria-label="t('common.find.usedTags')">
      <button v-for="x in rest" :key="x" type="button" class="old" :data-tag="x" @mousedown.prevent @click="add([x])">{{ x }}</button>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .field { display: flex; flex-direction: column; gap: 6px; }
  .label { font-size: 12px; letter-spacing: 1px; opacity: 0.85; }
  .box { min-height: 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 8px; border: 1px solid var(--field-border, var(--glass-border)); border-radius: 22px; background: var(--ghost-bg); }
  .box:focus-within { box-shadow: 0 0 12px var(--hairline); }
  .tag { height: 32px; display: inline-flex; align-items: center; gap: 5px; padding: 0 10px 0 12px; border-radius: 16px; background: var(--accent-soft); font-size: 13px; }
  input { flex: 1; min-width: 80px; height: 32px; padding: 0 8px; border: 0; background: none; color: inherit; font: inherit; font-size: 14px; outline: none; }
  .field .box > input:enabled:focus-visible { outline: none; }
  .known { display: flex; flex-wrap: wrap; gap: 6px; max-height: 108px; overflow-y: auto; }
  .old { height: 32px; padding: 0 12px; border: 1px dashed var(--ghost-border); border-radius: 16px; font-size: 13px; color: var(--text-soft); }
  .old:hover { border-color: currentColor; }
}
</style>
