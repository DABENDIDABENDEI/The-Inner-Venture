<script setup lang="ts">
// 提問分頁：還沒問時列出常見問題和各個功能；問了以後是一問一答。
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { aiReady } from '@/core/ai'
import { ChatBubble, Icon, TypingDots } from '@/ui'
import SettingsGroup from '../SettingsGroup.vue'
import type { Line } from '../../help/useAsk'
import { topicsIn } from '../../help/topics'
import FaqList from './FaqList.vue'
import TopicGrid from './TopicGrid.vue'

const props = defineProps<{ lines: Line[]; live?: string; page?: string }>()
const { t } = useI18n()
const end = ref<HTMLElement>()
const topics = computed(() => topicsIn())
const byId = computed(() => new Map(topics.value.map((x) => [x.id, x])))
const from = computed(() => (props.page ? byId.value.get(props.page) : undefined))
const COMMON = ['about/start', 'chat/noReply', 'about/noApi', 'api/network', 'chat/memory', 'backup/how']
const faq = computed(() => from.value?.faq ?? COMMON.flatMap((key) => topics.value.flatMap((x) => x.faq).find((f) => `${f.topic}/${f.id}` === key) ?? []))
/** 新的一句出來、AI 正在寫的時候，都停在最下面。 */
const toEnd = (): void => { void nextTick(() => end.value?.scrollIntoView({ block: 'end' })) }
watch(() => [props.lines.length, props.live], () => { if (props.lines.length) toEnd() }, { immediate: true })
</script>

<template>
  <div class="ask">
    <div v-if="lines.length" class="log" role="log">
      <div v-for="line in lines" :key="line.id" class="turn" :data-from="line.from">
        <ChatBubble :role="line.from === 'me' ? 'user' : 'char'">{{ line.text }}</ChatBubble>
        <SettingsGroup v-if="line.related?.length" class="related"><FaqList :items="line.related" /></SettingsGroup>
        <TopicGrid v-else-if="line.related && line.from === 'help' && !line.pages" class="related" />
        <div v-if="line.pages?.length" class="pages">
          <RouterLink v-for="id in line.pages" :key="id" :to="byId.get(id)?.to ?? '/'">{{ t('shell.help.openPage', { name: byId.get(id)?.name }) }}<Icon name="forward" :size="14" /></RouterLink>
        </div>
      </div>
      <div v-if="live !== undefined" class="turn"><ChatBubble state="sending"><template v-if="live">{{ live }}</template><TypingDots v-else :label="t('shell.help.thinking')" /></ChatBubble></div>
      <span ref="end" class="end" />
    </div>
    <template v-else>
      <p class="note">{{ t(aiReady ? 'shell.help.useAi' : 'shell.help.noAi') }}</p>
      <SettingsGroup :title="from ? t('shell.help.about', { name: from.name }) : t('shell.help.common')"><FaqList :items="faq" /></SettingsGroup>
      <TopicGrid />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .ask { display: flex; flex-direction: column; gap: 16px; }
  .note { padding: 0 4px; font-size: 13px; line-height: 1.6; color: var(--settings-muted); }
  .log, .turn { display: flex; flex-direction: column; gap: 14px; }
  .turn { gap: 8px; }
  .related { width: 100%; }
  .pages { display: flex; flex-wrap: wrap; gap: 8px; }
  .pages a {
    min-height: 40px; padding: 0 16px; border-radius: 20px; display: flex; align-items: center; gap: 4px; font-size: 13.5px; text-decoration: none;
    color: var(--settings-text); border: 1px solid var(--settings-border); background: var(--settings-surface); box-shadow: var(--settings-shadow);
  }
  .end { height: 1px; }
}
</style>
