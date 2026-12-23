<script setup lang="ts">
// 主畫面的隨筆：天氣小字、最新一篇的英文句子、日期。拉成整排（4x2）時句子可以多一行。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { resolvedTheme } from '@/core/theme'
import { featureRoute, useRepoQuery, type WidgetSize } from '@/core/feature'
import { GlassCard, Icon } from '@/ui'
import type { NotesRepo } from '../data/repo'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { data } = useRepoQuery('notes', (r: NotesRepo) => r.list())
const latest = computed(() => data.value?.[0])
const kicker = computed(() => t(`notes.kicker.${latest.value?.mood ?? 'rainy'}.${resolvedTheme.value === 'dark' ? 'night' : 'day'}`))
</script>

<template>
  <RouterLink :to="latest ? featureRoute('notes', 'edit', { id: latest.id }) : featureRoute('notes')" class="link">
    <GlassCard class="w" :data-size="size" pad="14px 16px" radius="card" :aria-label="t('notes.widget.label')">
      <div class="top"><span>{{ kicker }}</span><Icon name="edit" :size="16" /></div>
      <div class="serif quote">{{ latest?.whisper ?? latest?.title ?? t('notes.widget.empty') }}</div>
      <span class="line" aria-hidden="true" />
      <div class="foot" data-part="widget-label">{{ t('notes.widget.foot', { date: latest?.date ?? '' }) }}</div>
    </GlassCard>
  </RouterLink>
</template>

<style scoped>
@layer features {
  .link { display: block; color: inherit; text-decoration: none; }
  .w { height: var(--square-height, 168px); display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; justify-content: space-between; font-size: 10px; letter-spacing: 2px; opacity: 0.85; }
  .quote { margin-top: 14px; font-size: var(--quote-size, 22px); padding-bottom: var(--quote-tail, 0); line-height: var(--quote-line, 1.25); white-space: pre-line; text-shadow: var(--text-glow-soft); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .w[data-size='4x2'] .quote { -webkit-line-clamp: 3; }
  .line { margin-top: auto; height: 1px; background: var(--hairline); }
  .foot { margin-top: 6px; font-size: 10.5px; opacity: 0.8; }
  @container desktop-pages (max-height: 555px) {
    .quote { margin-top: 6px; font-size: var(--quote-size, 18px); }
  }
}
</style>
