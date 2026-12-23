<script setup lang="ts">
// 小遊戲大廳：每個遊戲一張卡，顯示進度；還沒做好的標「即將開放」。
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassCard, Icon, showToast, type IconName } from '@/ui'
import type { GamesRepo } from '../data/repo'
import type { GameId } from '../types'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('games', (r: GamesRepo) => r.list())
const ICONS: Record<GameId, IconName> = { guess: 'bulb', draw: 'edit', truth: 'heart', twenty: 'info' }
</script>

<template>
  <AppScreen screen="games-hub" feature="games" :title="t('games.name')" back-to="/">
    <p class="serif lead">{{ t('games.whisper') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="grid">
        <component
          :is="g.ready ? 'RouterLink' : 'button'" v-for="g in data" :key="g.id" :to="g.ready ? featureRoute('games', g.id) : undefined"
          :type="g.ready ? undefined : 'button'" class="link" :data-state="g.ready ? 'ready' : 'soon'" @click="!g.ready && showToast(t('games.soon'))"
        >
          <GlassCard radius="card" pad="12px 14px" class="card">
            <span class="ic"><Icon :name="ICONS[g.id]" :size="20" /></span>
            <span class="name">{{ t(`games.list.${g.id}.name`) }}</span>
            <span class="desc">{{ t(`games.list.${g.id}.desc`) }}</span>
            <span v-if="g.ready" class="meta">{{ t('games.progress', { level: g.level, total: g.total }) }}</span>
            <span v-else class="soon">{{ t('games.soonTag') }}</span>
            <span v-if="g.ready" class="bar" aria-hidden="true"><i :style="{ width: `${(g.level / g.total) * 100}%` }" /></span>
          </GlassCard>
        </component>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 14px; line-height: 1.3; opacity: 0.75; margin-bottom: 8px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .link { color: inherit; text-decoration: none; text-align: left; }
  .card { height: 100%; min-height: 132px; display: flex; flex-direction: column; gap: 4px; }
  [data-state='soon'] .card { opacity: 0.7; }
  .ic { width: 36px; height: 36px; margin-bottom: 6px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--icon-bg); box-shadow: var(--icon-shadow); }
  .name { font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .desc { font-size: 11.5px; line-height: 1.6; opacity: 0.8; }
  .meta { margin-top: auto; font-size: 11px; opacity: 0.85; }
  .soon { margin-top: auto; align-self: flex-start; height: 22px; padding: 0 10px; border-radius: 11px; border: 1px dashed var(--ghost-border); font-size: 10.5px; line-height: 20px; }
  .bar { height: 3px; border-radius: 2px; background: var(--track); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--text); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.8); }
}
</style>
