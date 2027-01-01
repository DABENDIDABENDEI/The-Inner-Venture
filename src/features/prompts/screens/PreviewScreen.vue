<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { useRepoQuery } from '@/core/feature'
import { listChats } from '@/core/identity'
import { loadPromptContext, previewTarget, type PromptContext } from '@/core/prompt'
import { AppScreen, AsyncBlock, GlassCard, TextField } from '@/ui'
import type { PromptsRepo } from '../data/repo'
import PromptReport from '../components/PromptReport.vue'
import { presetName } from '../logic/names'

const { t } = useI18n()
const { query } = useRoute()
const bookId = String(query.book ?? '')
// 從聊天設定過來時先選好那段對話，返回也回到那裡。
const chatId = String(query.chat ?? '')
const back = bookId ? '/app/worldbook/book?id=' + encodeURIComponent(bookId)
  : chatId ? '/app/chat/settings?id=' + encodeURIComponent(chatId) : '/app/prompts/home'
const { data, loading, error, reload } = useRepoQuery('prompts', async (_: PromptsRepo) => {
  const chats = await listChats()
  return { chats, target: await previewTarget(bookId, chats) }
})
const selected = ref('')
const chat = computed(() => selected.value || data.value?.chats.find((c) => c.id === chatId)?.id || data.value?.target?.chatId || data.value?.chats[0]?.id)
const context = shallowRef<PromptContext>()
const problem = shallowRef<unknown>()
const draft = ref('')
const retry = ref(0)
watch([chat, data, retry], async ([id, source], _, cleanup) => {
  context.value = undefined
  problem.value = undefined
  draft.value = ''
  if (!id || !source) return
  let current = true
  cleanup(() => { current = false })
  try {
    const result = await loadPromptContext(id)
    if (current) context.value = result
  } catch (err) { if (current) problem.value = err }
})
</script>

<template>
  <AppScreen screen="prompt-preview" feature="prompts" :title="t('prompts.inspectTitle')" :back-to="back">
    <AsyncBlock :loading="loading" :error="error" :empty="!chat" :empty-text="t('prompts.noChat')" @retry="reload">
      <div v-if="data" class="layout">
        <GlassCard class="controls" radius="card" pad="20px var(--card-inset)">
          <div class="heading">
            <h2>{{ t('prompts.conversation') }}</h2>
            <span v-if="context?.preset">{{ t('prompts.presets') }} · {{ presetName(context.preset) }}</span>
          </div>
          <div class="choices" role="group" :aria-label="t('prompts.conversation')">
            <button v-for="c in data.chats" :key="c.id" :aria-pressed="chat === c.id" type="button" @click="selected = c.id">{{ c.name }}</button>
          </div>
          <TextField v-model="draft" :label="t('prompts.test')" :multiline="true" :rows="2" />
          <p>{{ t('prompts.testHint') }}</p>
          <p v-if="context && data.target && !context.entries.some(e => e.bookId === bookId)" role="status">{{ t('prompts.notUsed', { name: data.target.name }) }}</p>
        </GlassCard>
        <AsyncBlock :loading="!context && !problem" :error="problem" @retry="retry++">
          <PromptReport v-if="context" :context="context" :draft="draft" />
        </AsyncBlock>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .layout { display: grid; align-items: start; gap: 20px; max-width: 1080px; margin: 4px auto 24px; }
  .controls { display: grid; gap: 14px; min-width: 0; }
  .heading, .choices { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .heading { justify-content: space-between; }
  h2 { font-size: 16px; font-weight: 500; }
  span, p { font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  button { min-height: 40px; padding: 6px 16px; font-size: 14px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); }
  button[aria-pressed=true] { color: var(--pill-text); background: var(--pill-bg); text-shadow: none; }
  button:hover { border-color: currentColor; }
  @container phone (min-width: 840px) {
    .layout { grid-template-columns: minmax(260px, 1fr) minmax(0, 1.65fr); gap: 24px; }
  }
  @container phone (min-width: 840px) and (min-height: 640px) {
    .controls { position: sticky; top: 4px; max-height: calc(100cqh - 130px); overflow-y: auto; }
  }
}
</style>
