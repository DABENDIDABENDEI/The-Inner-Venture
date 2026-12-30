<script setup lang="ts">
// 信箱：收到的、寄出的；還沒送到的排在最前面，寫著還有多久。
import { computed, onUnmounted, ref } from 'vue'
import { featureRoute } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, Icon, SegmentTabs, useKept } from '@/ui'
import AskSheet from '../components/AskSheet.vue'
import EnvelopeArt from '../components/EnvelopeArt.vue'
import { useLetters } from '../composables/useLetters'
import { leftOf } from '../logic/when'
import type { Letter } from '../types'

const { t } = useI18n()
const { letters, people, loading, error, reload } = useLetters()
const tab = useKept('tab', 'in')
const asking = ref(false)
const now = ref(Date.now())
const clock = setInterval(() => { now.value = Date.now() }, 15_000)
onUnmounted(() => clearInterval(clock))
const inbox = computed(() => letters.value.filter((x) => x.to === 'me'))
const sent = computed(() => letters.value.filter((x) => x.to !== 'me'))
const shown = computed(() => {
  const rows = tab.value === 'in' ? inbox.value : sent.value
  return [...rows.filter((x) => !x.delivered).sort((a, b) => a.arriveAt - b.arriveAt), ...rows.filter((x) => x.delivered).sort((a, b) => b.arriveAt - a.arriveAt)]
})
const unread = computed(() => inbox.value.filter((x) => x.delivered && !x.openedAt).length)
const isNew = (x: Letter): boolean => x.to === 'me' && !!x.delivered && !x.openedAt
function line(x: Letter): string {
  if (!x.delivered) { const { unit, n } = leftOf(x.arriveAt, now.value); return t(`letters.left.${unit}`, { n }) }
  if (isNew(x)) return t('letters.new')
  return formatDateTime(new Date(x.arriveAt))
}
/** 還在路上的信，看不到標題；自己寫給角色的除外。 */
const titleOf = (x: Letter): string => (x.to === 'me' && !x.openedAt ? t(x.from === 'me' ? 'letters.toSelf' : 'letters.fromHim', { name: people(x).from }) : x.title || t('letters.untitled'))
</script>

<template>
  <AppScreen screen="letters-home" feature="letters" :title="t('letters.name')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <SegmentTabs v-model="tab" look="line" :label="t('letters.name')" :items="[{ id: 'in', label: t('letters.inbox'), count: unread || undefined }, { id: 'out', label: t('letters.sent') }]" />
      <EmptyState v-if="!shown.length" :text="t(tab === 'in' ? 'letters.noInbox' : 'letters.noSent')" />
      <div v-else class="mail">
        <RouterLink v-for="x in shown" :key="x.id" class="one" :to="featureRoute('letters', 'letter', { id: x.id })" :data-letter="x.id" :data-new="isNew(x) || undefined" :data-way="!x.delivered || undefined">
          <EnvelopeArt v-bind="people(x)" :writer="x.from" :envelope="x.envelope" :stamp="x.stamp" :at="x.writtenAt" />
          <span class="text"><b>{{ titleOf(x) }}</b><span><Icon v-if="!x.delivered" name="clock" :size="13" />{{ line(x) }}</span></span>
        </RouterLink>
      </div>
    </AsyncBlock>
    <template #bottom>
      <div class="tools">
        <GlassButton variant="ghost" size="lg" data-act="ask" @click="asking = true">{{ t('letters.ask.open') }}</GlassButton>
        <RouterLink class="write" data-act="write" :to="featureRoute('letters', 'write')"><Icon name="edit" :size="19" />{{ t('letters.write.title') }}</RouterLink>
      </div>
    </template>
    <AskSheet v-model:open="asking" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .mail { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 26px 18px; padding: 22px 2px 24px; }
  .one { min-width: 0; display: grid; align-content: start; gap: 11px; color: inherit; text-decoration: none; }
  .one:active { opacity: 0.8; }
  [data-way] > :first-child { opacity: 0.62; }
  .text { min-width: 0; display: grid; gap: 3px; padding-left: 2px; font-size: 12px; color: var(--text-soft); }
  .text > * { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .text > span { display: flex; align-items: center; gap: 5px; }
  b { font-size: 14.5px; font-weight: 500; color: var(--text); }
  [data-new] .text > span { color: var(--accent); }
  [data-new] .text > span::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .tools { width: min(100%, 460px); margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .write { height: 48px; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 15px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); box-shadow: var(--pill-glow); text-shadow: none; text-decoration: none; }
}
</style>
