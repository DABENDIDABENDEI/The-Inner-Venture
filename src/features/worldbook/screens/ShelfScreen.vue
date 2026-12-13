<script setup lang="ts">
// 世界書書架：每本書一張卡（條目數、開關）。關掉的書，聊天時不會用到。
import { useI18n } from '@/core/i18n'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassCard, Icon, ToggleSwitch } from '@/ui'
import type { WorldbookRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('worldbook', (r: WorldbookRepo) => r.list())
async function toggle(id: string, on: boolean): Promise<void> {
  await (await loadRepo<WorldbookRepo>('worldbook')).setBookOn(id, on)
  await reload()
}
</script>

<template>
  <AppScreen screen="worldbook-shelf" feature="worldbook" :title="t('worldbook.title')" back-to="/">
    <p class="serif lead">{{ t('worldbook.whisper') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="list">
        <GlassCard v-for="(b, i) in data" :key="b.id" radius="card" pad="0" class="card" :data-state="b.on ? 'on' : 'off'">
          <RouterLink :to="featureRoute('worldbook', 'book', { id: b.id })" class="main">
            <span class="spine" :data-tone="i % 3" aria-hidden="true"><Icon name="book" :size="20" /></span>
            <span class="txt">
              <span class="name">{{ b.name }}</span>
              <span class="meta">{{ t('worldbook.count', { n: b.entries.length }) }} · {{ b.note }}</span>
            </span>
          </RouterLink>
          <ToggleSwitch :model-value="b.on" :label="t('worldbook.bookOn', { name: b.name })" class="sw" @update:model-value="toggle(b.id, $event)" />
        </GlassCard>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 17px; opacity: 0.85; margin-bottom: 14px; }
  .list { display: flex; flex-direction: column; gap: 12px; }
  .card { display: flex; align-items: center; padding-right: 14px; }
  .card[data-state='off'] .main { opacity: 0.55; }
  .main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 14px 16px; color: inherit; text-decoration: none; }
  .spine { width: 44px; height: 58px; flex: none; border-radius: 8px 14px 14px 8px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(232, 241, 242, 0.6); box-shadow: inset 6px 0 0 rgba(255, 255, 255, 0.18), 0 0 10px var(--hairline); }
  .spine[data-tone='0'] { background: radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%); }
  .spine[data-tone='1'] { background: linear-gradient(170deg, #FFE3EE 0%, #8FA6F0 55%, #2B3A78 100%); }
  .spine[data-tone='2'] { background: radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%); }
  .txt { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .meta { font-size: 11.5px; opacity: 0.75; }
}
</style>
