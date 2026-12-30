<script setup lang="ts">
// 猜詞：對方給提示，你輸入答案。提示用內建題庫時不用 API；由角色出時，每個提示問一次。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatComposer, GlassButton } from '@/ui'
import RoundFrame from '../components/RoundFrame.vue'
import WordSlots from '../components/WordSlots.vue'
import { useRound } from '../composables/useRound'
import { giveClue } from '../logic/ask-round'
import { LIMITS } from '../logic/round'
import { isAnswer, slotsOf, wordAt } from '../logic/words'
import type { RoundSetup } from '../types'

const { t } = useI18n()
const tools = useRound('guess')
const { round, busy, change, talk, ask, finish, begin } = tools
const draft = ref('')
const word = computed(() => wordAt(round.value?.word))
const slots = computed(() => (word.value ? slotsOf(word.value, round.value?.end ? 99 : round.value!.shown) : []))
const byApi = computed(() => round.value?.source === 'api')
const clues = computed(() => (byApi.value ? LIMITS.clues : word.value?.hints.length ?? 0))
/** 提示給完以後改成一個字一個字給，最後一個字不給。 */
const canShow = computed(() => !!word.value && round.value!.used >= clues.value && round.value!.shown < slots.value.length - 1)
const canHint = computed(() => !!round.value && (round.value.used < clues.value || canShow.value))

async function hint(tried = ''): Promise<void> {
  const r = round.value
  if (!r || !word.value || busy.value) return
  if (r.used >= clues.value) return canShow.value ? change((x) => { x.shown += 1 }) : undefined
  if (byApi.value) await ask((x) => giveClue(x, tried), (x, lines) => { talk('them', lines)(x); x.used += 1 })
  else await change((x) => { talk('them', [word.value!.hints[x.used]])(x); x.used += 1 })
}
async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text || !word.value || busy.value) return
  draft.value = ''
  await change(talk('me', [text]))
  if (isAnswer(text, word.value)) return finish('win', byApi.value)
  if (byApi.value && round.value!.used < clues.value) return hint(text)
  await change(talk('them', [t('games.round.wrong')]))
}
async function start(setup: RoundSetup): Promise<void> {
  await begin(setup)
  await hint()
}
</script>

<template>
  <RoundFrame game="guess" :tools="tools" :typing="busy" :note="t('games.guess.note', { n: round?.used ?? 0 })" @start="start">
    <WordSlots :slots="slots" />
    <template #acts>
      <GlassButton variant="ghost" size="sm" data-act="hint" :disabled="!canHint || busy" @click="hint()">{{ t(canShow ? 'games.guess.showOne' : canHint ? 'games.guess.hint' : 'games.guess.noMore') }}</GlassButton>
      <GlassButton variant="ghost" size="sm" data-act="give-up" @click="finish('lose', byApi)">{{ t('games.round.giveUp') }}</GlassButton>
    </template>
    <template #bottom>
      <ChatComposer v-model="draft" class="say" :placeholder="t('games.guess.placeholder')" :send-label="t('games.guess.send')" @send="submit" />
    </template>
  </RoundFrame>
</template>

<style scoped>
@layer features { .say { margin-top: 8px; } }
</style>
