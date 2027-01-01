<script setup lang="ts">
// 下棋：上面是對手，中間棋盤，下面是你和操作。你的棋永遠在下面。說的話收在畫面邊上的浮動窗。
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { aiReady } from '@/core/ai'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { meFor, type Me } from '@/core/identity'
import { AppScreen, AsyncBlock, GlassButton, Icon, ModalDialog } from '@/ui'
import BoardView from '../components/BoardView.vue'
import PausePanel from '../components/PausePanel.vue'
import PlayerBar from '../components/PlayerBar.vue'
import SavesSheet from '../components/SavesSheet.vue'
import SetupSheet from '../components/SetupSheet.vue'
import TalkFloat from '../components/TalkFloat.vue'
import { useMatch } from '../composables/useMatch'
import { useVisit } from '../composables/useVisit'
import { usePicking } from '../composables/usePicking'
import { fiveAt, other, RULES } from '../logic/boards'
import { isBoard, lastChoices, outcome, setupFor } from '../logic/match'

const { t } = useI18n()
const asked = useRoute().query.game
const game = isBoard(asked) ? asked : 'gomoku'
const { match, rival, loading, error, reload, now, pieces, myTurn, thinking, paused, pause, undoable, play, undo, resign, begin, pick, talking, say } = useMatch(game)
const { picked, targets, tap } = usePicking(game, now, myTurn, play)
const setup = ref(false)
const quitting = ref(false)
const saves = ref(false)
const router = useRouter()
const size = RULES[game].layout
const live = computed(() => !!match.value && !match.value.end)
const canTalk = computed(() => aiReady.value && !!match.value?.characterId)
const me = shallowRef<Me>()
watch(() => match.value?.characterId, async (id) => { me.value = await meFor({ characterId: id || undefined }) }, { immediate: true })
const mine = computed(() => match.value?.mine ?? 1)
const flip = computed(() => match.value?.mine === -1)
const last = computed(() => { const m = match.value?.moves.at(-1); return m ? [...(m.from === undefined ? [] : [m.from]), ...(m.path ?? []), m.to] : [] })
const alarm = computed(() => (now.value.check ? now.value.cells.indexOf(now.value.turn) : undefined))
const taken = (mine: boolean): number[] => now.value.took.filter((_, i) => ((i % 2 ? -1 : 1) === match.value?.mine) === mine)
const won = computed(() => (now.value.end?.why === 'five' ? fiveAt(now.value.cells, last.value.at(-1)!) : []))
const result = computed(() => (match.value?.end ? { title: t(`games.board.${outcome(match.value)}`), why: t(`games.endShort.${match.value.end.why}`) } : undefined))
const note = computed(() => {
  if (!match.value) return t('games.board.sample')
  if (result.value) return t('games.board.over')
  if (paused.value) return t('games.pause.title')
  const state = thinking.value || !myTurn.value ? t('games.board.thinking') : t('games.board.yourTurn')
  return now.value.check ? `${t('games.board.check')} · ${state}` : state
})
// 沒有下過的棋，一進來就直接選對手；從聊天的邀請進來就直接開始。
useVisit({ loading, error, now: () => match.value, begin: (card) => void begin(setupFor(game, card, lastChoices(), aiReady.value, t('games.computer'))), ask: () => { setup.value = true } })
</script>

<template>
  <AppScreen screen="games-board" feature="games" :title="t(`games.list.${game}.name`)" :help="`games.rules.${game}`" :scroll="false" back-to="/app/games/home">
    <template #end>
      <div class="ends">
        <GlassButton variant="round" :aria-label="t('games.saves.title')" data-act="saves" @click="saves = true"><Icon name="archive" /></GlassButton>
        <GlassButton variant="round" :aria-label="t('games.board.new')" data-act="new" @click="setup = true"><Icon name="refresh" /></GlassButton>
      </div>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="match" :data-game="game" :style="{ '--w': size.w, '--h': size.h }">
        <PlayerBar class="them" :game="game" :name="rival?.name ?? match?.name ?? t('games.computer')" :seed="rival?.seed ?? 0" :asset-id="rival?.avatarId" :note="note" :busy="thinking" :side="other(mine)" :taken="taken(false)" :turn="live && !myTurn && !paused" />
        <div class="table">
          <BoardView
            :game="game" :pieces="pieces" :flip="flip" :active="myTurn" :label="t(`games.list.${game}.name`)" :mine="mine" :won="won"
            :last="last" :targets="targets" :picked="picked" :alarm="alarm" @tap="tap"
          />
          <PausePanel v-if="paused" :step="match?.moves.length ?? 0" @resume="pause(false)" @saves="saves = true" @leave="router.push(featureRoute('games'))" />
        </div>
        <PlayerBar part="me" class="me" :game="game" :name="t('games.board.me')" :seed="me?.seed ?? 4" :asset-id="me?.avatarId" :note="match ? t('games.saves.step', { n: match.moves.length }) : ''" :busy="false" :side="mine" :taken="taken(true)" :turn="myTurn" />
        <div class="acts">
          <p v-if="result" class="result" role="status" data-part="match-result"><b>{{ result.title }}</b><span>{{ result.why }}</span></p>
          <template v-if="live">
            <GlassButton variant="ghost" size="sm" data-act="undo" :disabled="undoable === undefined || paused" @click="undo">{{ t('games.board.undo') }}</GlassButton>
            <GlassButton variant="ghost" size="sm" data-act="pause" :disabled="paused" @click="pause(true)">{{ t('games.pause.pause') }}</GlassButton>
            <GlassButton variant="ghost" size="sm" data-act="resign" :disabled="paused" @click="quitting = true">{{ t('games.board.resign') }}</GlassButton>
          </template>
          <GlassButton v-else size="sm" data-act="again" @click="setup = true">{{ match ? t('games.board.again') : t('games.setup.start') }}</GlassButton>
        </div>
        <TalkFloat v-if="match && (canTalk || match.talk.length)" :key="match.id" class="talk-float" :lines="match.talk" :typing="talking" :name="rival?.name ?? match.name" :seed="rival?.seed ?? 0" :asset-id="rival?.avatarId" :can-say="canTalk" @say="say" />
      </div>
    </AsyncBlock>
    <SetupSheet v-model:open="setup" :game="game" :replacing="!!match && !match.end && match.moves.length > 0" @start="begin" />
    <SavesSheet v-model:open="saves" :game="game" :current="match?.id" @pick="pick" @fresh="setup = true" />
    <ModalDialog v-model:open="quitting" danger :title="t('games.board.resignAsk')" :message="t('games.board.resignHint')" :confirm-text="t('games.board.resign')" @confirm="resign" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .ends { display: flex; gap: 8px; }
  /* 棋盤排在中間偏上：剩下的高度上面分三成、下面分七成。 */
  .match { position: relative; height: 100%; display: flex; flex-direction: column; gap: 8px; container-type: inline-size; }
  .match::before { content: ''; flex: 3 1 0; margin-bottom: -8px; }
  .match::after { content: ''; flex: 7 1 0; margin-top: -8px; }
  /* 棋盤跟著寬度走，太矮時才縮小。 */
  .table { position: relative; flex: 0 1 calc(100cqw * var(--h) / var(--w)); min-height: 0; container-type: size; display: flex; align-items: center; justify-content: center; }
  .me { padding-inline-end: 30px; }
  .acts { min-height: 42px; display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
  .acts > button { flex: 1; }
  .acts > .result ~ button { flex: none; }
  .result { margin-inline-end: auto; display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; color: var(--text-soft); }
  .result b { font-size: 18px; font-weight: var(--weight-medium); color: var(--text); }
  /* 橫放和電腦：棋盤在右邊，其他排在左邊，說的話直接攤開。 */
  @container phone (min-width: 640px) {
    .match { display: grid; grid-template: auto minmax(0, 1fr) auto auto / minmax(0, 1fr) minmax(0, 1.5fr); gap: 8px 28px; }
    .match::before, .match::after { content: none; }
    .table { grid-area: 1 / 2 / 5 / 3; }
    .them { grid-area: 1 / 1; }
    .talk-float { grid-area: 2 / 1; }
    .me { grid-area: 3 / 1; }
    .acts { grid-area: 4 / 1; }
  }
}
</style>
