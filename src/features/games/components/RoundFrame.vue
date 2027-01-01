<script setup lang="ts">
// 猜詞、你畫我猜、二十問、真心話共用的外框：上面是對方和說過的話，中間放遊戲自己的東西，下面是操作或結果。
import { computed, ref } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassButton, Icon } from '@/ui'
import type { RoundTools } from '../composables/useRound'
import { useVisit } from '../composables/useVisit'
import { answerOf, lastChoice, roundFor } from '../logic/round'
import type { RoundSetup, WordId } from '../types'
import RivalBar from './RivalBar.vue'
import RoundSetupSheet from './RoundSetupSheet.vue'
import SavesSheet from './SavesSheet.vue'
import TalkLog from './TalkLog.vue'

const props = defineProps<{ game: WordId; tools: RoundTools; note: string; /** 顯示對方正在輸入 */ typing: boolean }>()
const emit = defineEmits<{ start: [setup: RoundSetup] }>()
const { t } = useI18n()
const { round, rival, loading, error, reload } = props.tools
const setup = ref(false)
const saves = ref(false)
/** 答案；對方沒猜出你想的東西時，程式也不知道答案。 */
const outcome = computed(() => {
  const r = round.value
  if (!r?.end) return ''
  if (r.game === 'truth') return t('games.round.answered', { n: r.used })
  const word = answerOf(r)
  return word ? t('games.round.answer', { word }) : t('games.round.missed', { who: rival.value?.name ?? r.name })
})
// 沒有玩過的，一進來就直接選對手；從聊天的邀請進來就直接開始。要靠 API 的遊戲，沒設定好就照樣打開設定。
useVisit({
  loading, error, now: () => round.value,
  begin: (card) => { if (aiReady.value || props.game === 'guess') emit('start', roundFor(props.game, card, lastChoice(props.game), aiReady.value, t('games.computer'))); else setup.value = true },
  ask: () => { setup.value = true },
})
</script>

<template>
  <AppScreen :screen="`games-${game}`" feature="games" :title="t(`games.list.${game}.name`)" :help="`games.rules.${game}`" :scroll="false" back-to="/app/games/home">
    <template #end>
      <div class="ends">
        <GlassButton variant="round" :aria-label="t('games.saves.title')" data-act="saves" @click="saves = true"><Icon name="archive" /></GlassButton>
        <GlassButton variant="round" :aria-label="t('games.round.new')" data-act="new" @click="setup = true"><Icon name="refresh" /></GlassButton>
      </div>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="play" :data-game="game">
        <RivalBar :name="rival?.name ?? round?.name ?? t('games.computer')" :seed="rival?.seed ?? 0" :asset-id="rival?.avatarId" :note="round ? (round.end ? t('games.round.ended') : note) : t('games.round.idle')" :busy="typing" />
        <TalkLog class="log" :lines="round?.talk ?? []" :typing="typing" />
        <div v-if="$slots.default && round" class="table"><slot /></div>
        <div class="acts">
          <template v-if="!round || round.end">
            <p v-if="round" class="result" role="status" data-part="round-result">
              <b>{{ t(`games.round.${round.end}`) }}</b><span>{{ outcome }}</span>
            </p>
            <GlassButton size="sm" data-act="again" @click="setup = true">{{ round ? t('games.round.next') : t('games.setup.start') }}</GlassButton>
          </template>
          <slot v-else name="acts" />
        </div>
      </div>
    </AsyncBlock>
    <template v-if="round && !round.end" #bottom><slot name="bottom" /></template>
    <SavesSheet v-model:open="saves" :game="game" :current="round?.id" @pick="tools.pick" @fresh="setup = true" />
    <RoundSetupSheet v-model:open="setup" :game="game" :replacing="!!round && !round.end && round.used > 0" @start="emit('start', $event)" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .ends { display: flex; gap: 8px; }
  .play { height: 100%; display: flex; flex-direction: column; gap: 8px; }
  .log { flex: 1 1 40px; }
  .table { flex: none; min-height: 0; }
  .play[data-game='draw'] .table { flex: 0 1 460px; container-type: size; }
  .acts { min-height: 42px; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
  .result { margin-inline-end: auto; display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; color: var(--text-soft); }
  .result b { font-size: 18px; font-weight: var(--weight-medium); color: var(--text); }
  @container phone (min-width: 640px) {
    .play[data-game='draw'] { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) minmax(0, 1.4fr); gap: 8px 28px; }
    .play[data-game='draw'] .table { grid-area: 1 / 2 / 4 / 3; }
  }
}
</style>
