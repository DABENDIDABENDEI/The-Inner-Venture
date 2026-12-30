<script setup lang="ts">
// 真心話：輪流回答。輪到你時題目來自題庫或對方；輪到對方時你可以換一題或自己想一題。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatComposer, GlassButton } from '@/ui'
import RoundFrame from '../components/RoundFrame.vue'
import { useRound } from '../composables/useRound'
import { hearTruth, tellTruth, thinkQuestion } from '../logic/ask-round'
import { pickQuestion } from '../logic/words'
import type { Round, RoundSetup } from '../types'

const { t } = useI18n()
const tools = useRound('truth')
const { round, busy, change, talk, ask, finish, begin } = tools
const draft = ref('')
const myTurn = computed(() => round.value?.step === 'me')
const asked = (r?: Round): string[] => (r?.talk ?? []).filter((l) => l.mark).map((l) => l.text)
/** 對方的題目：先給一題，可以換，也可以直接改成自己想問的。 */
const idea = ref('')
const swap = (): void => { idea.value = pickQuestion([...asked(round.value), idea.value]) }
watch(() => round.value?.step, (step) => { if (step === 'them' && !round.value?.topic) swap() }, { immediate: true })

/** 輪到你：放上題目。題目由角色出、但還沒有題目時，先請他想。 */
function yourTurn(r: Round, topic: string): void {
  Object.assign(r, { step: 'me', topic: topic || (r.source === 'local' ? pickQuestion(asked(r)) : undefined) })
  if (r.topic) talk('them', [r.topic], 'ask')(r)
}
const think = (): Promise<boolean> => ask((r) => thinkQuestion(r, asked(r)), (r, next) => yourTurn(r, next))
async function another(): Promise<void> {
  await change((r) => {
    const old = r.talk.splice(r.talk.map((l) => !!l.mark).lastIndexOf(true), 1).map((l) => l.text)
    delete r.topic
    if (r.source === 'local') yourTurn(r, pickQuestion([...asked(r), ...old]))
  })
  if (!round.value?.topic) await think()
}
/** 輪到對方回答。沒回覆時題目留著，可以再按一次。 */
const answerNow = (): Promise<boolean> => ask((r) => tellTruth(r, r.source === 'api', asked(r)), (r, { lines, next }) => {
  talk('them', lines)(r)
  r.used += 1
  yourTurn(r, next)
})
async function question(text: string): Promise<void> {
  await change((r) => { r.topic = text; talk('me', [text], 'ask')(r) })
  if (await answerNow() && !round.value?.topic) await think()
}
async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text || busy.value || !round.value) return
  if (!myTurn.value) {
    if (round.value.topic) return
    draft.value = ''
    return question(text)
  }
  if (!round.value.topic) return
  const { topic } = round.value
  draft.value = ''
  await change((r) => { talk('me', [text])(r); r.used += 1; r.step = 'them'; delete r.topic })
  await ask((r) => hearTruth(r, topic, text), (r, lines) => { talk('them', lines)(r) })
}
const skip = (): Promise<void> => change((r) => { delete r.topic; r.step = 'them' })
async function start(setup: RoundSetup): Promise<void> {
  await begin(setup)
  if (setup.host === 'them') return change((r) => { r.step = 'them' })
  await change((r) => yourTurn(r, ''))
  if (!round.value?.topic) await think()
}
</script>

<template>
  <RoundFrame game="truth" :tools="tools" :typing="busy" :note="t(busy && myTurn ? 'games.truth.thinking' : myTurn ? 'games.truth.yours' : 'games.truth.theirs')" @start="start">
    <template #acts>
      <template v-if="busy" />
      <template v-else-if="myTurn">
        <GlassButton v-if="!round?.topic" size="sm" data-act="think" @click="think">{{ t('games.truth.getAsk') }}</GlassButton>
        <GlassButton v-else variant="ghost" size="sm" data-act="swap" @click="another">{{ t('games.truth.swap') }}</GlassButton>
        <GlassButton variant="ghost" size="sm" data-act="skip" @click="skip">{{ t('games.truth.skip') }}</GlassButton>
      </template>
      <GlassButton v-else-if="round?.topic" size="sm" data-act="retry" @click="answerNow">{{ t('games.round.retry') }}</GlassButton>
      <div v-else class="idea" data-part="truth-idea">
        <span class="topic">{{ idea }}</span>
        <GlassButton variant="ghost" size="sm" data-act="swap" @click="swap">{{ t('games.truth.swap') }}</GlassButton>
        <GlassButton size="sm" data-act="ask" @click="question(idea)">{{ t('games.truth.ask') }}</GlassButton>
      </div>
      <GlassButton v-if="round?.used && !busy" variant="ghost" size="sm" data-act="stop" @click="finish('done', false)">{{ t('games.truth.stop') }}</GlassButton>
    </template>
    <template #bottom>
      <ChatComposer v-model="draft" class="say" :placeholder="t(myTurn ? 'games.truth.answerHint' : 'games.truth.questionHint')" :send-label="t('games.board.send')" @send="submit" />
    </template>
  </RoundFrame>
</template>

<style scoped>
@layer features {
  .say { margin-top: 8px; }
  .idea { flex: 1 1 100%; display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--glass-border); border-radius: var(--radius-card); background: var(--glass-bg); }
  .topic { flex: 1; min-width: 0; font-size: 14px; line-height: 1.6; }
}
</style>
