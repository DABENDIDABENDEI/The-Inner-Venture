<script setup lang="ts">
// 主畫面的小遊戲：上次玩到哪、繼續。
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { GlassCard } from '@/ui'
import type { GamesRepo } from '../data/repo'

const { t } = useI18n()
const { data } = useRepoQuery('games', (r: GamesRepo) => r.progress())
</script>

<template>
  <GlassCard class="w" pad="12px 12px 12px 20px" :aria-label="t('games.name')">
    <RouterLink :to="featureRoute('games')" class="txt">
      <div class="title" data-part="widget-label">{{ t('games.name') }}</div>
      <div v-if="data" class="sub">{{ t('games.widget.last', { game: t(`games.list.${data.last}.name`), level: data.level }) }}</div>
    </RouterLink>
    <RouterLink :to="featureRoute('games', 'guess')" class="go">{{ t('games.widget.continue') }}</RouterLink>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { display: flex; align-items: center; gap: 12px; border-radius: 32px; }
  .txt { flex: 1; min-width: 0; color: inherit; text-decoration: none; }
  .title { font-size: 14px; letter-spacing: 1px; }
  .sub { font-size: 11.5px; opacity: 0.8; }
  .go { height: 40px; padding: 0 18px; flex: none; border-radius: 20px; display: flex; align-items: center; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-size: 13px; font-weight: var(--weight-regular); text-decoration: none; }
}
</style>
