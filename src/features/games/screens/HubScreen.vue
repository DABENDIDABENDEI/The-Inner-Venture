<script setup lang="ts">
// 小遊戲大廳：棋類顯示戰績或還沒下完的那局，其他遊戲顯示進度；還沒做好的標「即將開放」。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, showToast } from '@/ui'
import GameCard from '../components/GameCard.vue'
import type { GamesRepo } from '../data/repo'
import { BOARD_IDS, type BoardId } from '../logic/boards'
import { isMyTurn, tally } from '../logic/match'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('games', async (r: GamesRepo) => ({ words: await r.list(), matches: await r.matches() }))
const boards = computed(() => BOARD_IDS.map((id) => {
  const all = data.value?.matches ?? []
  const open = all.find((m) => m.game === id && !m.end)
  const score = tally(all, (m) => m.game === id)
  return { id, live: !!open, meta: open ? `${open.name} · ${t(isMyTurn(open) ? 'games.yourTurn' : 'games.theirTurn')}` : score.win + score.lose + score.draw ? t('games.record', { ...score }) : t('games.fresh') }
}))
const to = (id: BoardId) => featureRoute('games', 'board', { game: id })
</script>

<template>
  <AppScreen screen="games-hub" feature="games" :title="t('games.name')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <h2 class="head">{{ t('games.group.board') }}</h2>
      <div class="grid">
        <RouterLink v-for="b in boards" :key="b.id" class="link" :to="to(b.id)" :data-game="b.id"><GameCard :id="b.id" :meta="b.meta" :live="b.live" /></RouterLink>
      </div>
      <h2 class="head">{{ t('games.group.other') }}</h2>
      <div class="grid">
        <component
          :is="g.ready ? 'RouterLink' : 'button'" v-for="g in data?.words" :key="g.id" :to="g.ready ? featureRoute('games', g.id) : undefined"
          :type="g.ready ? undefined : 'button'" class="link" :data-state="g.ready ? 'ready' : 'soon'" @click="!g.ready && showToast(t('games.soon'))"
        >
          <GameCard :id="g.id" :meta="g.ready ? t('games.progress', { level: g.level, total: g.total }) : undefined" :part="g.ready ? g.level / g.total : undefined" />
        </component>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .head { margin: 4px 0 10px; font-size: 13px; letter-spacing: 1px; font-weight: var(--weight-regular); color: var(--text-soft); }
  .grid + .head { margin-top: 20px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .link { color: inherit; text-decoration: none; text-align: left; }
  [data-state='soon'] { opacity: 0.7; }
  @container phone (min-width: 760px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
}
</style>
