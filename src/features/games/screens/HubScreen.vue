<script setup lang="ts">
// 小遊戲大廳：每個遊戲顯示還沒結束的那局，或戰績。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock } from '@/ui'
import GameCard from '../components/GameCard.vue'
import type { GamesRepo } from '../data/repo'
import { BOARD_IDS } from '../logic/boards'
import { isMyTurn, tally } from '../logic/match'
import { scoreOf, WORD_IDS } from '../logic/round'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('games', async (r: GamesRepo) => ({ rounds: await r.rounds(), matches: await r.matches() }))
const record = (s: { win: number; lose: number; draw?: number }): string => (s.win + s.lose + (s.draw ?? 0) ? t(s.draw === undefined ? 'games.recordShort' : 'games.record', { ...s }) : t('games.fresh'))
/** 還沒玩完的不只一局時，寫有幾個存檔。 */
const live = (text: string, n: number): string => (n > 1 ? `${text} · ${t('games.saves.count', { n })}` : text)
const boards = computed(() => BOARD_IDS.map((id) => {
  const all = data.value?.matches ?? []
  const saves = all.filter((m) => m.game === id && !m.end)
  const [open] = saves
  return { id, to: featureRoute('games', 'board', { game: id }), live: !!open, meta: open ? live(`${open.name} · ${t(isMyTurn(open) ? 'games.yourTurn' : 'games.theirTurn')}`, saves.length) : record(tally(all, (m) => m.game === id)) }
}))
const words = computed(() => WORD_IDS.map((id) => {
  const all = data.value?.rounds ?? []
  const saves = all.filter((r) => r.game === id && !r.end)
  const [open] = saves
  const s = scoreOf(all, id)
  const n = id === 'guess' ? s.win : s.answered
  const past = id === 'guess' || id === 'truth' ? (n ? t(`games.tally.${id}`, { n }) : t('games.fresh')) : record(s)
  return { id, to: featureRoute('games', id), live: !!open, meta: open ? live(t('games.tally.live', { name: open.name }), saves.length) : past }
}))
const groups = computed(() => [{ id: 'board', games: boards.value }, { id: 'other', games: words.value }])
</script>

<template>
  <AppScreen screen="games-hub" feature="games" :title="t('games.name')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-for="g in groups" :key="g.id">
        <h2 class="head">{{ t(`games.group.${g.id}`) }}</h2>
        <div class="grid">
          <RouterLink v-for="x in g.games" :key="x.id" class="link" :to="x.to" :data-game="x.id"><GameCard :id="x.id" :meta="x.meta" :live="x.live" /></RouterLink>
        </div>
      </template>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .head { margin: 4px 0 10px; font-size: 13px; letter-spacing: 1px; font-weight: var(--weight-regular); color: var(--text-soft); }
  .grid + .head { margin-top: 20px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .link { color: inherit; text-decoration: none; text-align: left; }
  @container phone (min-width: 760px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
}
</style>
