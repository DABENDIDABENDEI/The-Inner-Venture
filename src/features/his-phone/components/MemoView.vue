<script setup lang="ts">
// 他的備忘錄：上面是你們的小本子（來自聊天），下面是他自己寫的；點一則翻開那一頁。
import { computed } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import type { HisAppData, Memo } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

const props = defineProps<{ data: HisAppData['memo'] }>()
const { t } = useI18n()
const when = useWhen()
const { item, open, saw } = usePeek()
const OURS = 'ours'
const memo = computed(() => props.data.memos.find((m) => m.id === item.value))
const timeOf = (m: Memo): string => (m.at ? when(m.at) : m.date ?? '')
function read(m: Memo): void {
  saw(t('his-phone.seen.memo', { title: m.title }))
  open(m.id)
}
</script>

<template>
  <AppPage v-if="memo">
    <article class="sheet">
      <p class="date">{{ memo.at ? formatDateTime(new Date(memo.at)) : memo.date }}</p>
      <h2>{{ memo.title }}</h2>
      <p class="text">{{ memo.body }}</p>
    </article>
    <template #foot><AskButton :title="memo.title" :note="memo.body.split('\n')[0]" :text="t('his-phone.ask.memo', { title: memo.title, body: memo.body })" /></template>
  </AppPage>
  <AppPage v-else-if="item === OURS" :title="t('his-phone.ours.title')">
    <ul class="todo"><li v-for="n in data.ours" :key="n.id" :data-done="n.done || undefined"><Icon :name="n.done ? 'check' : 'clock'" :size="17" /><span>{{ n.text }}</span></li></ul>
  </AppPage>
  <AppPage v-else :title="t('his-phone.apps.memo')" :sub="t('his-phone.count.memos', { n: data.memos.length })">
    <button v-if="data.ours.length" type="button" class="ours" @click="open(OURS)"><Icon name="book" :size="20" /><span>{{ t('his-phone.ours.title') }}</span><b>{{ data.ours.length }}</b><Icon name="forward" :size="16" /></button>
    <div v-if="data.memos.length" class="list">
      <button v-for="m in data.memos" :key="m.id" type="button" class="memo" @click="read(m)">
        <span class="title"><Icon v-if="m.pinned" name="pin" :size="13" :aria-label="t('his-phone.pinned')" />{{ m.title }}</span>
        <span class="line"><time>{{ timeOf(m) }}</time>{{ m.body.split('\n').join(' ') }}</span>
      </button>
    </div>
    <p v-else class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .sheet { padding: 4px 4px 30px; animation: flip 0.32s ease-out; }
  .date { font-size: 12.5px; text-align: center; color: rgb(var(--his-text-rgb) / 0.5); }
  h2 { margin: 16px 0 12px; font-size: 25px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
  .text { font-size: 17px; line-height: 32px; white-space: pre-wrap; overflow-wrap: anywhere; background: repeating-linear-gradient(transparent 0 31px, rgb(var(--his-text-rgb) / 0.07) 31px 32px); }
  .list, .ours { border-radius: 16px; background: var(--his-card); overflow: hidden; }
  .ours { width: 100%; min-height: 52px; margin-bottom: 18px; padding: 0 14px; display: flex; align-items: center; gap: 11px; font-size: 16px; color: inherit; text-align: start; }
  .ours span { flex: 1; }
  .ours > svg:first-child { color: var(--his-accent); }
  .ours b { font-weight: 400; color: rgb(var(--his-text-rgb) / 0.5); }
  .memo { width: 100%; padding: 13px 16px; display: flex; flex-direction: column; gap: 4px; text-align: start; color: inherit; }
  .memo + .memo { box-shadow: 0 -1px 0 rgb(var(--his-text-rgb) / 0.08); }
  .memo:active, .ours:active { background: rgb(var(--his-text-rgb) / 0.06); }
  .title { display: flex; align-items: center; gap: 5px; font-size: 16.5px; font-weight: 600; }
  .title svg { color: var(--his-accent); }
  .line { font-size: 14px; color: rgb(var(--his-text-rgb) / 0.6); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .line time { margin-inline-end: 8px; color: rgb(var(--his-text-rgb) / 0.85); }
  .todo { display: flex; flex-direction: column; gap: 2px; }
  .todo li { min-height: 46px; display: flex; align-items: center; gap: 12px; font-size: 16.5px; line-height: 1.5; border-bottom: 1px solid rgb(var(--his-text-rgb) / 0.08); }
  .todo svg { flex: none; color: var(--his-accent); }
  .todo li[data-done] span { text-decoration: line-through; opacity: 0.5; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes flip { from { opacity: 0; transform: translateY(14px); } }
}
</style>
