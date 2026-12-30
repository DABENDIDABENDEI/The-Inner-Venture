<script setup lang="ts">
// 幫助：「提問」由 AI 照幫助內容回答（沒有 API 時當搜尋用），「自檢」檢查 API、儲存空間、備份、版本這些。?from= 是從哪一頁的說明來的。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, ChatComposer, GlassButton, Icon, SegmentTabs, useKept } from '@/ui'
import AskPanel from '../components/help/AskPanel.vue'
import CheckPanel from '../components/help/CheckPanel.vue'
import { topicsIn } from '../help/topics'
import { useAsk } from '../help/useAsk'
import { useChecks } from '../help/useChecks'

const { t } = useI18n()
const { query } = useRoute()
const tab = useKept('tab', query.tab === 'check' ? 'check' : 'ask')
const tabs = computed(() => ['ask', 'check'].map((id) => ({ id, label: t(`shell.help.tabs.${id}`), count: id === 'check' ? bad.value : 0 })))
/** from 是語言檔的位置，例如 calendar.help。 */
const page = topicsIn().find((x) => x.key === query.from)?.id
const { items, bad, busy: checking, run, go, copy, problems } = useChecks()
const { lines, live, busy, ask, stop, clear } = useAsk(() => page, problems)
const draft = ref('')

function send(): void {
  if (busy.value) return
  void ask(draft.value)
  draft.value = ''
}
function askAboutChecks(): void {
  tab.value = 'ask'
  void ask(t('shell.help.check.askThis'))
}
</script>

<template>
  <AppScreen screen="settings-help" :title="t('shell.help.title')">
    <template #end>
      <GlassButton v-if="tab === 'ask' && lines.length" variant="round" :aria-label="t('shell.help.clear')" @click="clear"><Icon name="trash" /></GlassButton>
    </template>
    <template #top><SegmentTabs v-model="tab" :items="tabs" :label="t('shell.help.tabsLabel')" look="line" /></template>
    <AskPanel v-if="tab === 'ask'" :lines="lines" :live="live" :page="page" />
    <CheckPanel v-else :items="items" :bad="bad" :busy="checking" @run="run" @go="go" @copy="copy" @ask="askAboutChecks" />
    <template v-if="tab === 'ask'" #bottom>
      <div class="bottom">
        <GlassButton v-if="busy" variant="ghost" size="sm" @click="stop">{{ t('shell.help.stop') }}</GlassButton>
        <ChatComposer v-model="draft" :placeholder="t('shell.help.placeholder')" :send-label="t('shell.help.send')" @send="send" />
      </div>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer components {
  .bottom { flex: none; padding: 8px 0 4px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .bottom :deep(form) { width: 100%; }
}
</style>
