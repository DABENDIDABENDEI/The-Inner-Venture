<script setup lang="ts">
// 你們的小本子：一本攤開的活頁紙。打勾＝做到了，叉＝劃掉，最下面一行直接寫；他聊天時也會自己寫。
import { computed, ref } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon } from '@/ui'
import type { Note } from '../types'
import PromptLink from './PromptLink.vue'

const SHOWN = 6
const props = defineProps<{ chatId: string; notes: Note[]; busy: boolean }>()
const emit = defineEmits<{ add: [text: string]; toggle: [id: string]; remove: [id: string]; ask: [] }>()
const { t } = useI18n()
const draft = ref('')
const all = ref(false)
/** 還沒做的在前面。 */
const sorted = computed(() => [...props.notes.filter((n) => !n.done), ...props.notes.filter((n) => n.done)])
const shown = computed(() => (all.value ? sorted.value : sorted.value.slice(0, SHOWN)))
function add(): void {
  if (draft.value.trim()) emit('add', draft.value.trim())
  draft.value = ''
}
</script>

<template>
  <div data-set="notes">
    <div class="paper">
      <p v-if="!notes.length" class="line empty">{{ t('chat.notes.empty') }}</p>
      <div v-for="n in shown" :key="n.id" class="line" :data-state="n.done ? 'done' : 'open'">
        <button type="button" role="checkbox" class="tick" :aria-checked="!!n.done" :aria-label="t('chat.notes.check', { text: n.text })" @click="$emit('toggle', n.id)"><span><Icon v-if="n.done" name="check" :size="15" :stroke-width="2.4" /></span></button>
        <span class="text">{{ n.text }}<small>{{ t(`chat.notes.by.${n.by}`) }}</small></span>
        <button type="button" class="off" :aria-label="t('chat.notes.remove', { text: n.text })" @click="$emit('remove', n.id)"><Icon name="close" :size="14" /></button>
      </div>
      <button v-if="shown.length < notes.length" type="button" class="line more" @click="all = true">{{ t('chat.notes.more', { n: notes.length - shown.length }) }}</button>
      <form class="line" @submit.prevent="add">
        <Icon name="edit" :size="17" class="pen" />
        <input v-model="draft" :aria-label="t('chat.notes.add')" :placeholder="t('chat.notes.placeholder')" enterkeyhint="done" maxlength="80">
        <button v-if="draft.trim()" type="submit" class="go">{{ t('chat.notes.add') }}</button>
      </form>
    </div>
    <div class="foot">
      <GlassButton v-if="aiReady" variant="ghost" size="sm" data-act="ask" :disabled="busy" @click="$emit('ask')">{{ busy ? t('chat.notes.working') : t('chat.notes.run') }}</GlassButton>
      <PromptLink text="chat.notes.ask" :chat-id="chatId" />
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .paper {
    position: relative; padding: 8px 8px 8px 34px; border-radius: 10px 16px 16px 10px; color: rgb(var(--paper-ink-rgb)); text-shadow: none; box-shadow: 0 4px 12px rgb(var(--shadow-rgb) / 0.18);
    background: linear-gradient(90deg, transparent 28px, rgb(var(--paper-rose-rgb)) 28px 29.5px, transparent 29.5px), rgb(var(--paper-base-rgb) / 0.95);
  }
  /* 左邊一排裝訂孔。 */
  .paper::before { content: ''; position: absolute; inset: 14px auto 14px 9px; width: 10px; background: radial-gradient(circle, rgb(var(--paper-ink-rgb) / 0.28) 0 4px, transparent 4.5px) 0 0 / 10px 26px; }
  .line { width: 100%; min-height: 46px; display: flex; align-items: center; gap: 4px; font-size: 14.5px; line-height: 1.45; text-align: start; }
  .line + .line { border-top: 1px solid rgb(var(--paper-ink-rgb) / 0.13); }
  .empty, .more { padding-inline: 10px; font-size: 13px; }
  .tick, .off { flex: none; width: 44px; height: 44px; display: grid; place-items: center; color: inherit; }
  .tick span { width: 21px; height: 21px; display: grid; place-items: center; border: 1.5px solid rgb(var(--paper-ink-rgb) / 0.6); border-radius: 7px; }
  .line[data-state='done'] .tick span { background: rgb(var(--paper-mint-rgb)); }
  .line[data-state='done'] .text { text-decoration: line-through rgb(var(--paper-ink-rgb) / 0.32); }
  .text { flex: 1; min-width: 0; padding: 8px 0; overflow-wrap: anywhere; }
  small { display: inline-block; margin-inline-start: 8px; font-size: 11.5px; opacity: 0.8; }
  .off { opacity: 0.6; }
  .off:hover, .more:hover, .go:hover { opacity: 1; text-decoration: underline; }
  .pen { flex: none; margin: 0 11px 0 12px; opacity: 0.7; }
  input { flex: 1; min-width: 0; height: 44px; border: 0; background: none; color: inherit; font-size: 14.5px; outline: none; }
  input::placeholder { color: rgb(var(--paper-ink-rgb) / 0.62); }
  form:focus-within { box-shadow: inset 0 -2px rgb(var(--paper-ink-rgb) / 0.5); }
  .go { flex: none; min-height: 44px; padding: 0 10px; color: inherit; font-size: 13px; }
  .foot { margin-top: 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; }
}
</style>
