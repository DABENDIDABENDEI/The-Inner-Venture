<script setup lang="ts">
import { computed, ref } from 'vue'
import { assemblePrompt, estimateTokens, slotList, type Decision, type PromptContext } from '@/core/prompt'
import { withLanguage } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { GlassCard } from '@/ui'
import { blockName } from '../logic/names'

const props = defineProps<{ context: PromptContext; draft: string }>()
const { t } = useI18n()
const timeline = ref<HTMLElement>()
function locate(i: number) {
  const row = timeline.value?.querySelector<HTMLElement>('[data-index="' + i + '"]')
  row?.scrollIntoView({ block: 'center', behavior: 'instant' })
  row?.focus({ preventScroll: true })
}
const report = computed(() => {
  const { context, draft } = props
  const history = [...context.history]
  if (draft.trim()) history.push({ id: 'preview-' + history.length, role: 'user', content: draft.trim() })
  const made = assemblePrompt({ ...context, history })
  const { decisions } = made
  const lines = withLanguage(made.lines)
  const tokens = lines.reduce((sum, line) => sum + estimateTokens(line.content), 0)
  const missed = decisions.filter((d) => !d.active)
  const hits = lines.flatMap((line, i) => line.decision ? [{ i, title: line.decision.entry.title }] : [])
  return { lines, missed, tokens, hits }
})

const slotName = (name: string): string => t(slotList().find((s) => s.name === name)?.label ?? name)

function reason(d: Decision) {
  return t('prompts.reasons.' + d.reason, {
    key: d.key, source: d.source, count: d.remaining, chance: d.entry.probability, scan: d.entry.scanDepth,
  })
}
function location(d: Decision) {
  if (d.actualDepth === undefined) return t('worldbook.positions.' + d.entry.position)
  const label = d.actualDepth === d.entry.depth ? 'prompts.depth' : 'prompts.clamped'
  return t(label, { n: d.entry.depth, actual: d.actualDepth })
}
</script>

<template>
  <div ref="timeline" class="report">
    <GlassCard class="summary" radius="card" pad="18px var(--card-inset)">
      <div class="row">
        <h2>{{ t('prompts.hits', { n: report.hits.length }) }}</h2>
        <span>{{ t('prompts.total', { count: report.lines.length, tokens: report.tokens }) }}</span>
      </div>
      <div v-if="report.hits.length" class="hits">
        <button v-for="hit in report.hits" :key="hit.i" type="button" @click="locate(hit.i)">{{ hit.i + 1 }} · {{ hit.title }}</button>
      </div>
      <p>{{ t('prompts.simulated') }}</p>
      <details v-if="report.missed.length">
        <summary>{{ t('prompts.missed', { n: report.missed.length }) }}</summary>
        <p v-for="(d, i) in report.missed" :key="i">{{ d.entry.bookName }} · {{ d.entry.title }} — {{ reason(d) }}</p>
      </details>
    </GlassCard>
    <GlassCard radius="card" pad="20px var(--card-inset)" class="timeline">
      <h2>{{ t('prompts.order') }}</h2>
      <article v-for="(line, i) in report.lines" :key="i" :data-index="i" :tabindex="line.decision ? -1 : undefined" :data-entry="line.decision?.entry.id" :data-role="line.role">
        <div class="row">
          <b>{{ i + 1 }} · {{ t('prompts.roles.' + line.role) }}<template v-if="line.block"> · {{ blockName(line.block) }}</template><template v-else-if="line.slot"> · {{ t('prompts.auto', { name: slotName(line.slot) }) }}</template></b>
          <span>{{ t('prompts.tokens', { n: estimateTokens(line.content) }) }}</span>
        </div>
        <template v-if="line.decision">
          <h3>{{ line.decision.entry.bookName }} · {{ line.decision.entry.title }}</h3>
          <p>{{ reason(line.decision) }} · {{ location(line.decision) }}</p>
        </template>
        <div class="content">{{ line.content }}</div>
      </article>
    </GlassCard>
  </div>
</template>

<style scoped>
@layer features {
  .report { min-width: 0; display: grid; gap: 18px; }
  .hits { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
  .hits button { min-height: 38px; padding: 6px 14px; font-size: 13px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); }
  .hits button:hover, article:focus { outline: 2px solid var(--text-soft); }
  .row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 12px; }
  h2, h3, b { font-weight: 500; }
  h2 { font-size: 16px; }
  h3 { font-size: 15px; margin-top: 10px; }
  .row, p, summary { font-size: 13px; line-height: 1.65; color: var(--text-soft); }
  p { margin-top: 6px; }
  summary { margin-top: 8px; cursor: pointer; padding-block: 8px; }
  summary:hover { text-decoration: underline; }
  article { padding-block: 16px; }
  article + article { border-top: 1px solid var(--hairline); }
  article:last-child { padding-bottom: 0; }
  article[data-entry] { padding: 14px 16px; border: 1px solid var(--ghost-border); border-radius: 18px; background: color-mix(in srgb, var(--accent-soft) 45%, var(--round-btn-bg)); margin-block: 12px; }
  article[data-entry] + article { border-top: none; }
  .content { margin-top: 8px; font-size: 14px; line-height: 1.7; white-space: pre-wrap; }
}
</style>
