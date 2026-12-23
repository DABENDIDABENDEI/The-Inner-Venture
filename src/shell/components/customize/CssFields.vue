<script setup lang="ts">
// 「CSS」分頁：只作用在這一項的 CSS 屬性，和幾個可以一鍵插入的範例。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { ExpandEditor } from '@/ui'
const props = defineProps<{ css: string; kind: string }>()
const emit = defineEmits<{ set: [css: string] }>()
const { t } = useI18n()
const CHIPS = [
  { k: 'dashed', v: 'border-style: dashed;' },
  { k: 'round', v: 'border-radius: 50%;' },
  { k: 'tilt', v: 'transform: rotate(-6deg);' },
  { k: 'neon', v: 'box-shadow: 0 0 6px #FFC6DD, 0 0 18px #FF8FC0;' },
]
const text = computed({ get: () => props.css, set: (v: string) => emit('set', v) })
function insert(v: string): void {
  emit('set', `${props.css.replace(/\s+$/, '')}${props.css.trim() ? '\n' : ''}${v}`)
}
</script>

<template>
  <div class="ta">
    <div class="top"><label for="item-css">{{ t('shell.edit.cssLabel', { kind }) }}</label><ExpandEditor v-model="text" code lazy :title="t('shell.edit.cssLabel', { kind })" /></div>
    <textarea id="item-css" v-model.lazy="text" spellcheck="false" placeholder="border: 2px dashed #FFC6DD;&#10;transform: rotate(-4deg);" data-part="code" />
  </div>
  <div class="chips">
    <span class="lbl">{{ t('shell.edit.cssInsert') }}</span>
    <button v-for="c in CHIPS" :key="c.k" type="button" class="chip" @click="insert(c.v)">{{ t(`shell.edit.cssChips.${c.k}`) }}</button>
  </div>
  <div class="note">{{ t('shell.edit.cssNote', { kind }) }}</div>
</template>

<style scoped>
@layer components {
  .ta { display: flex; flex-direction: column; gap: 6px; font-size: 11.5px; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  textarea {
    height: 130px; padding: 12px 14px; resize: none; border: 1px solid var(--ghost-border); border-radius: 18px; background: var(--code-bg);
    color: var(--code-text); font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 12px; line-height: 1.6; outline: none;
  }
  textarea:focus-visible { border-color: var(--accent); }
  .chips { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .lbl { font-size: 11px; opacity: 0.8; }
  .chip { height: 30px; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); font-size: 11.5px; color: inherit; }
  .note { font-size: 10.5px; opacity: 0.7; }
}
</style>
