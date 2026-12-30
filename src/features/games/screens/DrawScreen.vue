<script setup lang="ts">
// 你畫我猜：你畫、對方看圖猜；或對方用線條畫、你來猜。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatComposer, GlassButton } from '@/ui'
import DrawPad from '../components/DrawPad.vue'
import DrawTools from '../components/DrawTools.vue'
import RoundFrame from '../components/RoundFrame.vue'
import WordSlots from '../components/WordSlots.vue'
import { useRound } from '../composables/useRound'
import { drawWord, guessDrawing } from '../logic/ask-round'
import { LIMITS } from '../logic/round'
import { toPicture, WIDTHS, type Stroke } from '../logic/strokes'
import { isAnswer, pickWord, slotsOf, wordAt } from '../logic/words'
import type { RoundSetup } from '../types'

const { t } = useI18n()
const tools = useRound('draw')
const { round, busy, change, talk, ask, finish, begin } = tools
const pad = ref<InstanceType<typeof DrawPad>>()
const pen = ref(0)
const width = ref(1)
const draft = ref('')
const mine = computed(() => round.value?.host === 'me')
const word = computed(() => wordAt(round.value?.word))
const live = computed(() => !!round.value && !round.value.end)
const left = computed(() => LIMITS.guesses - (round.value?.used ?? 0))
const slots = computed(() => (word.value ? slotsOf(word.value, round.value?.shown ?? 0) : []))
const note = computed(() => {
  if (mine.value) return t(busy.value ? 'games.draw.guessing' : 'games.draw.left', { n: left.value })
  return t(busy.value ? 'games.draw.drawing' : 'games.draw.yourGuess')
})
const add = (stroke: Stroke): Promise<void> => change((r) => { r.strokes.push(stroke) })
/** 還沒讓對方猜過時才能換題。 */
const swap = (): Promise<void> => change((r) => { r.word = pickWord([r.word!]); r.strokes = [] })

/** 讓對方看圖猜。猜錯可以接著畫，再讓他猜。 */
async function show(): Promise<void> {
  const { paper, pens } = pad.value!.colors()
  let guess = ''
  const ok = await ask(async (r) => {
    const picture = await toPicture(r.strokes, (i) => pens[i], paper)
    const out = await guessDrawing(r, picture, r.talk.filter((l) => l.mark).map((l) => l.text))
    guess = out.guess
    return out
  }, (r, { guess: said, lines }) => { talk('them', lines)(r); talk('them', [said], 'ask')(r); r.used += 1 })
  if (!ok || !word.value) return
  if (isAnswer(guess, word.value)) return finish('win', true)
  await change(talk('me', [t('games.round.wrong')]))
  if (left.value <= 0) await finish('lose', true)
}
const theirDrawing = (): Promise<boolean> => ask(drawWord, (r, { strokes, lines }) => {
  if (r.strokes.length) r.redraws += 1
  r.strokes = strokes
  talk('them', lines)(r)
})
async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text || !word.value || busy.value || !round.value?.strokes.length) return
  draft.value = ''
  await change((r) => { talk('me', [text])(r); r.used += 1 })
  if (isAnswer(text, word.value)) return finish('win', true)
  await change(talk('them', [t('games.round.wrong')]))
}
const canShow = computed(() => !!round.value && round.value.used > 1 && round.value.shown < slots.value.length - 1)
async function start(setup: RoundSetup): Promise<void> {
  await begin(setup)
  if (setup.host === 'them') await theirDrawing()
}
</script>

<template>
  <RoundFrame game="draw" :tools="tools" :typing="busy" :note="note" @start="start">
    <div class="board">
      <DrawPad ref="pad" class="pad" :strokes="round?.strokes ?? []" :label="t('games.draw.canvas')" :active="mine && live && !busy" :replay="!mine" :pen="pen" :width="WIDTHS[width]" @draw="add" />
    </div>
    <template #acts>
      <template v-if="mine">
        <span class="word" data-part="draw-word">{{ t('games.draw.word', { word: word?.answer ?? '' }) }}</span>
        <GlassButton v-if="!round?.used" variant="ghost" size="sm" data-act="swap" :disabled="busy" @click="swap">{{ t('games.draw.swap') }}</GlassButton>
        <GlassButton v-else variant="ghost" size="sm" data-act="give-up" :disabled="busy" @click="finish('lose', true)">{{ t('games.round.giveUp') }}</GlassButton>
        <GlassButton size="sm" data-act="show" :disabled="busy || !round?.strokes.length" @click="show">{{ t('games.draw.ask') }}</GlassButton>
      </template>
      <template v-else>
        <WordSlots class="slots" :slots="slots" />
        <GlassButton v-if="canShow" variant="ghost" size="sm" data-act="show-one" @click="change((r) => { r.shown += 1 })">{{ t('games.guess.showOne') }}</GlassButton>
        <GlassButton v-if="!round?.strokes.length || round.redraws < LIMITS.redraws" variant="ghost" size="sm" data-act="redraw" :disabled="busy" @click="theirDrawing">{{ t(round?.strokes.length ? 'games.draw.redraw' : 'games.round.retry') }}</GlassButton>
        <GlassButton variant="ghost" size="sm" data-act="give-up" @click="finish('lose', true)">{{ t('games.round.giveUp') }}</GlassButton>
      </template>
    </template>
    <template #bottom>
      <DrawTools v-if="mine" v-model:pen="pen" v-model:width="width" class="say" :empty="busy || !round?.strokes.length" @undo="change((r) => { r.strokes.pop() })" @clear="change((r) => { r.strokes = [] })" />
      <ChatComposer v-else v-model="draft" class="say" :placeholder="t('games.guess.placeholder')" :send-label="t('games.guess.send')" @send="submit" />
    </template>
  </RoundFrame>
</template>

<style scoped>
@layer features {
  .board { height: 100%; display: flex; align-items: center; justify-content: center; }
  .pad { width: min(100cqw, 100cqh); }
  .word { margin-inline-end: auto; font-size: 16px; }
  .slots { margin-inline-end: auto; }
  .slots :deep(.slot) { width: 30px; height: 34px; border-radius: 9px; font-size: 16px; }
  .say { margin-top: 8px; }
}
</style>
