<script setup lang="ts">
// 輸入框。多行的在右上角有「展開編輯」。keyboard 決定手機跳出哪種鍵盤；autocomplete 讓系統自動填入（例如簡訊驗證碼）。
import { useId } from 'vue'
import ExpandEditor from './ExpandEditor.vue'

const model = defineModel<string>({ default: '' })
withDefaults(defineProps<{ label?: string; placeholder?: string; multiline?: boolean; rows?: number; type?: string; keyboard?: 'text' | 'url' | 'tel' | 'numeric'; autocomplete?: string; disabled?: boolean }>(), {
  rows: 3, type: 'text',
})
const id = useId()
</script>

<template>
  <div v-if="multiline" data-part="input" class="field">
    <div class="top">
      <label :for="id" class="label">{{ label }}</label>
      <ExpandEditor v-model="model" :title="label" :placeholder="placeholder" />
    </div>
    <textarea :id="id" v-model="model" class="control" :rows="rows" :placeholder="placeholder" />
  </div>
  <label v-else data-part="input" class="field">
    <span v-if="label" class="label">{{ label }}</span>
    <input v-model="model" class="control" :type="type" :inputmode="keyboard" :autocomplete="autocomplete" :disabled="disabled" :placeholder="placeholder" />
  </label>
</template>

<style scoped>
@layer components {
  .field { display: flex; flex-direction: column; gap: 6px; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-block: -5px; }
  .label { font-size: 12px; letter-spacing: 1px; opacity: 0.85; }
  .control {
    width: 100%; min-height: 44px; padding: 10px 16px; border-radius: 22px; resize: none;
    border: 1px solid var(--field-border, var(--glass-border)); background: var(--ghost-bg); outline: none;
    font-size: 14px; line-height: 1.5; text-shadow: none;
  }
  textarea.control { border-radius: 18px; }
  .control:disabled { opacity: 0.5; }
  .control:focus { box-shadow: 0 0 12px var(--hairline); }
}
</style>
