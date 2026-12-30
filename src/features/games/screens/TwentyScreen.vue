<script setup lang="ts">
// 二十問：對方想好時你提問、猜答案；你想好時對方提問，你只要按「是／不是／不一定」。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatComposer, GlassButton, SegPick } from '@/ui'
import RoundFrame from '../components/RoundFrame.vue'
import { useRound } from '../composables/useRound'
import { answerQuestion, nextQuestion } from '../logic/ask-round'
import { LIMITS } from '../logic/round'
import { isAnswer, wordAt } from '../logic/words'
import type { RoundSetup, TalkLine } from '../types'

const { t } = useI18n()
const tools = useRound('twenty')
const { round, busy, change, talk, ask, finish, begin } = tools
const draft = ref('')
const mode = ref<'ask' | 'guess'>('ask')
const mine = computed(() => round.value?.host === 'me')
const spent = computed(() => (round.value?.used ?? 0) >= LIMITS.questions)
const modes = computed(() => (['ask', 'guess'] as const).map((v) => ({ v, label: t(`games.twenty.${v}`) })))
const guessing = computed(() => mode.value === 'guess' || spent.value)
const REPLIES = ['yes', 'no', 'maybe'] as const

/** 你提問；用完 20 題以後只能猜。猜錯算一題。 */
async function submit(): Promise<void> {
  const text = draft.value.trim()
  const word = wordAt(round.value?.word)
  if (!text || !word || busy.value) return
  draft.value = ''
  if (guessing.value) {
    await change(talk('me', [t('games.twenty.isIt', { word: text })]))
    if (isAnswer(text, word)) return finish('win', true)
    if (spent.value) return finish('lose', true)
    return change((r) => { talk('them', [t('games.round.wrong')])(r); r.used += 1 })
  }
  await change(talk('me', [text], 'ask'))
  if (!await ask((r) => answerQuestion(r, text), (r, lines) => { talk('them', lines)(r); r.used += 1 })) {
    // 沒回覆：把這一題放回輸入框，可以直接再送一次。
    if (!round.value?.end && round.value?.talk.at(-1)?.text === text) { await change((r) => { r.talk.pop() }); draft.value ||= text }
  }
}

/** 對方問過的題目和你的回答，一題一行。 */
function logOf(lines: TalkLine[]): string[] {
  return lines.flatMap((l, i) => (l.mark ? [`${l.text} ${lines.slice(i + 1).find((x) => x.from === 'me')?.text ?? ''}`.trim()] : []))
}
const next = (): Promise<boolean> => ask((r) => nextQuestion(r, logOf(r.talk)), (r, { step, topic, lines }) => {
  if (lines.length) talk('them', lines)(r)
  talk('them', [step === 'guess' ? t('games.twenty.isIt', { word: topic }) : topic], 'ask')(r)
  Object.assign(r, { step, topic })
})
async function reply(key: (typeof REPLIES)[number] | 'right' | 'wrong'): Promise<void> {
  if (busy.value || !round.value?.topic) return
  const { topic, used } = round.value
  await change((r) => { talk('me', [t(`games.twenty.${key}`)])(r); r.used += 1; delete r.topic; delete r.step })
  if (key === 'right') { await change((r) => { r.answer = topic }); return finish('lose', true) }
  if (used + 1 >= LIMITS.questions) return finish('win', false)
  await next()
}
const start = (setup: RoundSetup): Promise<void> => begin(setup)
</script>

<template>
  <RoundFrame game="twenty" :tools="tools" :typing="busy" :note="t('games.twenty.asked', { n: round?.used ?? 0 })" @start="start">
    <template #acts>
      <template v-if="mine">
        <template v-if="round?.topic">
          <template v-if="round.step === 'guess'">
            <GlassButton data-act="right" @click="reply('right')">{{ t('games.twenty.right') }}</GlassButton>
            <GlassButton variant="ghost" data-act="wrong" @click="reply('wrong')">{{ t('games.twenty.wrong') }}</GlassButton>
          </template>
          <GlassButton v-for="k in REPLIES" v-else :key="k" :variant="k === 'maybe' ? 'ghost' : 'pill'" class="reply" :data-act="k" @click="reply(k)">{{ t(`games.twenty.${k}`) }}</GlassButton>
        </template>
        <template v-else>
          <p v-if="!round?.used" class="think">{{ t('games.twenty.think') }}</p>
          <GlassButton data-act="ready" :disabled="busy" @click="next">{{ t(round?.used ? 'games.twenty.nextAsk' : 'games.twenty.ready') }}</GlassButton>
        </template>
      </template>
      <template v-else>
        <SegPick v-if="!spent" v-model="mode" class="mode" :options="modes" :label="t('games.twenty.mode')" />
        <p v-else class="think">{{ t('games.twenty.last') }}</p>
        <GlassButton variant="ghost" size="sm" data-act="give-up" @click="finish('lose', true)">{{ t('games.round.giveUp') }}</GlassButton>
      </template>
    </template>
    <template v-if="!mine" #bottom>
      <ChatComposer v-model="draft" class="say" :placeholder="t(guessing ? 'games.twenty.guessHint' : 'games.twenty.askHint')" :send-label="t('games.guess.send')" @send="submit" />
    </template>
  </RoundFrame>
</template>

<style scoped>
@layer features {
  .say { margin-top: 8px; }
  .mode { margin-inline-end: auto; }
  .think { flex: 1; font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  .reply { flex: 1; }
}
</style>
