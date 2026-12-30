<script setup lang="ts">
// 最後那張空白頁：輪到你就寫、交給他；在他那裡就等，或讓他現在寫。
import { computed } from 'vue'
import { aiReady } from '@/core/ai'
import { featureRoute } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { penOf } from '@/core/paper'
import { GlassButton, PaperSheet, showToast } from '@/ui'
import { failed, handOver, write, writing } from '../logic/flow'
import type { DiaryBook } from '../types'

const props = defineProps<{ book: DiaryBook; name: string; fresh: number }>()
const { t } = useI18n()
const id = computed(() => props.book.id)
const busy = computed(() => !!writing[id.value])
const due = computed(() => (props.book.dueAt && props.book.dueAt > Date.now() ? t('diary.next.due', { time: formatDateTime(new Date(props.book.dueAt)) }) : ''))
async function hand(): Promise<void> {
  try { await handOver(id.value) } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <PaperSheet class="page" :sheet="{ ...book.sheet, tape: 'none' }" :pen="penOf(book.holder === 'him' ? id : 'me')" :data-holder="book.holder">
    <div class="mid">
      <template v-if="book.holder === 'me'">
        <p class="say">{{ fresh ? t('diary.next.ready', { name }) : t('diary.next.mine') }}</p>
        <GlassButton v-if="fresh" size="lg" class="act" data-act="hand" @click="hand">{{ t('diary.next.hand', { name }) }}</GlassButton>
        <RouterLink class="act line" data-act="write" :to="featureRoute('diary', 'write', { with: id })">{{ t(fresh ? 'diary.next.again' : 'diary.next.write') }}</RouterLink>
        <button v-if="!fresh" type="button" class="act quiet" data-act="hand" @click="hand">{{ t('diary.next.straight', { name }) }}</button>
      </template>
      <template v-else>
        <svg v-if="busy" class="pen" viewBox="0 0 120 44" aria-hidden="true"><path class="ink" d="M6 34c10-18 14-18 15-8s8 4 13-5 9-6 9 3 8 3 12-4 9-5 10 2 9 4 14-2 9-4 11 1 8 1 14-2" /></svg>
        <p class="say" role="status">{{ busy ? t('diary.next.writing', { name }) : t('diary.next.his', { name }) }}</p>
        <p v-if="!busy && due" class="small">{{ due }}</p>
        <p v-if="failed[id]" class="small" role="alert">{{ t('diary.next.failed') }}</p>
        <GlassButton v-if="aiReady && !busy" class="act" data-act="now" @click="write(id)">{{ t(failed[id] ? 'common.retry' : 'diary.next.now') }}</GlassButton>
        <p v-if="!aiReady" class="small">{{ t('diary.next.noApi', { name }) }}<RouterLink to="/settings/api">{{ t('diary.next.setup') }}</RouterLink></p>
      </template>
    </div>
  </PaperSheet>
</template>

<style scoped>
@layer features {
  .page { min-height: 100%; display: grid; }
  .mid { place-self: center; display: grid; justify-items: center; gap: 12px; text-align: center; }
  .say { font-size: 1.12em; }
  .small { max-width: 260px; font: 13px/1.6 var(--font-ui); opacity: 0.8; }
  .small a { margin-left: 6px; color: inherit; text-underline-offset: 3px; }
  .act { min-height: 44px; margin-top: 8px; padding: 0 26px; font: 500 15px/1 var(--font-ui); letter-spacing: 0; }
  .act.line { display: flex; align-items: center; border: 1px solid currentColor; border-radius: 22px; color: inherit; text-decoration: none; }
  .act.quiet { margin-top: 0; padding: 0 12px; color: inherit; font-size: 13.5px; opacity: 0.75; text-decoration: underline; text-underline-offset: 4px; }
  .pen { width: 130px; }
  .ink { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-dasharray: 190; animation: draw 2.6s ease-in-out infinite; }
  @keyframes draw { from { stroke-dashoffset: 190; } 70%, 100% { stroke-dashoffset: 0; } }
  @media (prefers-reduced-motion: reduce) { .ink { animation: none; } }
}
</style>
