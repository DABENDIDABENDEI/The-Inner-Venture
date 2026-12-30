<script setup lang="ts">
// 下棋：上面是對手和他說的話，中間棋盤，下面是你的操作。你的棋永遠在下面。
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChatComposer, GlassButton, Icon, ModalDialog } from '@/ui'
import BoardView from '../components/BoardView.vue'
import PlayerBar from '../components/PlayerBar.vue'
import SetupSheet from '../components/SetupSheet.vue'
import SideDot from '../components/SideDot.vue'
import TakenPieces from '../components/TakenPieces.vue'
import TalkLog from '../components/TalkLog.vue'
import { useMatch } from '../composables/useMatch'
import { useVisit } from '../composables/useVisit'
import { usePicking } from '../composables/usePicking'
import { fiveAt, other, RULES } from '../logic/boards'
import { isBoard, lastChoices, outcome, setupFor } from '../logic/match'

const { t } = useI18n()
const asked = useRoute().query.game
const game = isBoard(asked) ? asked : 'gomoku'
const { match, rival, loading, error, reload, now, pieces, myTurn, thinking, undoable, play, undo, resign, begin, talking, say } = useMatch(game)
const { picked, targets, tap } = usePicking(game, now, myTurn, play)
const setup = ref(false)
const quitting = ref(false)
const draft = ref('')
const size = RULES[game].layout
/** 能對話時一開始就留好位置，話出來時棋盤才不會移動、害人點歪。 */
const canTalk = computed(() => aiReady.value && (!match.value || !!match.value.characterId))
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
  const state = thinking.value || !myTurn.value ? t('games.board.thinking') : t('games.board.yourTurn')
  return now.value.check ? `${t('games.board.check')} · ${state}` : state
})
// 沒有下過的棋，一進來就直接選對手；從聊天的邀請進來就直接開始。
useVisit({ loading, error, now: () => match.value, begin: (card) => void begin(setupFor(game, card, lastChoices(), aiReady.value, t('games.computer'))), ask: () => { setup.value = true } })
async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  await say(text)
}
</script>

<template>
  <AppScreen screen="games-board" feature="games" :title="t(`games.list.${game}.name`)" :help="`games.rules.${game}`" :scroll="false" back-to="/app/games/home">
    <template #end>
      <GlassButton variant="round" :aria-label="t('games.board.new')" data-act="new" @click="setup = true"><Icon name="refresh" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="match" :data-game="game" :data-quiet="(!canTalk && !match?.talk.length) || undefined" :style="{ '--w': size.w, '--h': size.h }">
        <PlayerBar :game="game" :name="rival?.name ?? match?.name ?? t('games.computer')" :seed="rival?.seed ?? 0" :asset-id="rival?.avatarId" :note="note" :busy="thinking" :side="other(mine)" :taken="taken(false)" />
        <TalkLog class="log" :lines="match?.talk ?? []" :typing="talking" />
        <div class="table">
          <BoardView
            :game="game" :pieces="pieces" :flip="flip" :active="myTurn" :label="t(`games.list.${game}.name`)" :mine="mine" :won="won"
            :last="last" :targets="targets" :picked="picked" :alarm="alarm" @tap="tap"
          />
        </div>
        <div class="acts">
          <p v-if="result" class="result" role="status" data-part="match-result"><b>{{ result.title }}</b><span>{{ result.why }}</span></p>
          <span v-else class="me"><SideDot :game="game" :side="mine" />{{ t('games.board.me') }}</span>
          <TakenPieces v-if="!result" class="mine" :game="game" :pieces="taken(true)" :label="t('games.board.took', { name: t('games.board.me') })" />
          <template v-if="match && !match.end">
            <GlassButton variant="ghost" size="sm" data-act="undo" :disabled="undoable === undefined" @click="undo">{{ t('games.board.undo') }}</GlassButton>
            <GlassButton variant="ghost" size="sm" data-act="resign" @click="quitting = true">{{ t('games.board.resign') }}</GlassButton>
          </template>
          <GlassButton v-else size="sm" data-act="again" @click="setup = true">{{ match ? t('games.board.again') : t('games.setup.start') }}</GlassButton>
        </div>
      </div>
    </AsyncBlock>
    <template v-if="canTalk && match" #bottom>
      <ChatComposer v-model="draft" class="say" :placeholder="t('games.board.say')" :send-label="t('games.board.send')" @send="submit" />
    </template>
    <SetupSheet v-model:open="setup" :game="game" :replacing="!!match && !match.end && match.moves.length > 0" @start="begin" />
    <ModalDialog v-model:open="quitting" danger :title="t('games.board.resignAsk')" :message="t('games.board.resignHint')" :confirm-text="t('games.board.resign')" @confirm="resign" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .match { height: 100%; display: flex; flex-direction: column; gap: 8px; container-type: inline-size; }
  .log { flex: 1 1 40px; }
  /* 棋盤跟著寬度走，太矮時才縮小。 */
  .table { flex: 0 1 calc(100cqw * var(--h) / var(--w)); min-height: 0; container-type: size; display: flex; align-items: center; justify-content: center; }
  .acts { min-height: 42px; display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
  .me { display: flex; align-items: center; gap: 7px; font-size: 14px; }
  .me:nth-last-child(3), .result { margin-inline-end: auto; }
  .mine { justify-content: flex-start; }
  .result { display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; color: var(--text-soft); }
  .result b { font-size: 18px; font-weight: var(--weight-medium); color: var(--text); }
  /* 沒有對話時，對手貼著棋盤，整組放在中間。 */
  .match[data-quiet] { justify-content: center; }
  .match[data-quiet] > .log { display: none; }
  .say { margin-top: 8px; }
  /* 橫放和電腦：棋盤在右邊，其他排在左邊。 */
  @container phone (min-width: 640px) {
    .match { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) minmax(0, 1.5fr); gap: 8px 28px; }
    .table { grid-area: 1 / 2 / 4 / 3; }
    .match[data-quiet] > .log { display: flex; }
  }
}
</style>
