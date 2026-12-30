<script setup lang="ts">
// 主畫面的小遊戲：上次玩到哪、繼續。預設是一長條（4x1），拉成方塊（2x2）時改成上下排。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery, type WidgetSize } from '@/core/feature'
import { GlassCard } from '@/ui'
import type { GamesRepo } from '../data/repo'
import { isMyTurn } from '../logic/match'
import type { GameId } from '../types'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { data } = useRepoQuery('games', async (r: GamesRepo) => ({ round: (await r.rounds()).find((x) => !x.end), match: (await r.matches()).find((m) => !m.end), last: [...await r.rounds(), ...await r.matches()].sort((a, b) => b.at - a.at)[0] }))
const gameName = (id: GameId): string => t(`games.list.${id}.name`)
/** 先顯示還沒結束的那一局（最近玩的那個），都沒有就顯示上次玩的。 */
const now = computed(() => {
  if (!data.value) return
  const { round, match, last } = data.value
  if (match && (!round || match.at >= round.at)) return { text: t('games.widget.match', { game: gameName(match.game), state: t(isMyTurn(match) ? 'games.yourTurn' : 'games.theirTurn') }), to: featureRoute('games', 'board', { game: match.game }), live: true }
  if (round) return { text: t('games.widget.match', { game: gameName(round.game), state: t('games.round.live') }), to: featureRoute('games', round.game), live: true }
  return { text: last ? t('games.widget.last', { game: gameName(last.game), name: last.name }) : t('games.widget.none'), to: featureRoute('games'), live: false }
})
</script>

<template>
  <GlassCard class="w" :data-size="size" pad="12px 12px 12px 20px" :aria-label="t('games.name')">
    <RouterLink :to="featureRoute('games')" class="txt">
      <div class="title" data-part="widget-label">{{ t('games.name') }}</div>
      <div v-if="now" class="sub">{{ now.text }}</div>
    </RouterLink>
    <RouterLink :to="now?.to ?? featureRoute('games')" class="go">{{ t(now?.live ? 'games.widget.continue' : 'games.widget.open') }}</RouterLink>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { display: flex; align-items: center; gap: 12px; border-radius: var(--radius-panel); }
  .txt { flex: 1; min-width: 0; color: inherit; text-decoration: none; }
  .title { font-size: 14px; letter-spacing: 1px; }
  .sub { font-size: 11.5px; opacity: 0.8; }
  .w[data-size='2x2'] { height: var(--square-height, 168px); flex-direction: column; align-items: stretch; border-radius: var(--radius-card); }
  .w[data-size='2x2'] .txt { flex: 1; }
  .w[data-size='2x2'] .title { font-size: 16px; letter-spacing: 2px; }
  .w[data-size='2x2'] .sub { margin-top: 4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .w[data-size='2x2'] .go { justify-content: center; }
  .go { height: 40px; padding: 0 18px; flex: none; border-radius: 20px; display: flex; align-items: center; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-size: 13px; font-weight: var(--weight-regular); text-decoration: none; }
}
</style>
