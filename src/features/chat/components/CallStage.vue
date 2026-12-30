<script setup lang="ts">
// 通話畫面的上面：他的頭像、名字、聊了多久，下面是字幕。他說話時頭像外圈會動，點一下換你說。群通話換成所有成員，字幕寫上是誰說的。
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, clockOf, TypingDots, useSeconds } from '@/ui'
import { interrupt } from '../logic/call/session'
import { now } from '../logic/call/state'
import CallSeats from './CallSeats.vue'

const { t } = useI18n()
const seconds = useSeconds(() => (now.value?.phase === 'talking' ? now.value.since : undefined))
const status = computed(() => {
  const call = now.value
  if (!call) return ''
  if (call.phase === 'over') return t(`chat.call.over${call.seats ? 'Group' : ''}.${call.ended ?? 'done'}`)
  return call.phase === 'talking' ? clockOf(seconds.value) : t('common.call.waiting')
})
const SHOWN = 8
const nameOf = (who?: string): string | undefined => now.value?.seats?.find((s) => s.id === who)?.name
const lines = computed(() => (now.value?.lines ?? []).map((l, i) => ({ ...l, id: i, name: nameOf(l.who) })).slice(-SHOWN))
const mood = computed(() => (now.value?.phase === 'talking' ? now.value.mood : now.value?.phase === 'dialing' ? 'ringing' : ''))
const hearing = computed(() => now.value?.hearing ?? '')
const box = ref<HTMLElement>()
watch([() => lines.value.at(-1)?.text, () => lines.value.length, hearing, mood], () => nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight, behavior: 'smooth' })))
</script>

<template>
  <div v-if="now" class="stage" :data-mood="mood" :data-group="!!now.seats || undefined" :data-quiet="!lines.length || undefined" @click="interrupt">
    <div class="who">
      <CallSeats v-if="now.seats" :seats="now.seats" :speaker="now.speaker" :ringing="mood === 'ringing'" />
      <span v-else class="face"><i /><i /><i /><AvatarBlob :seed="now.contact.seed" :asset-id="now.contact.avatarId" :size="124" shape="round" /></span>
      <h1>{{ now.contact.name }}</h1>
      <p class="status" role="status">{{ status }}</p>
    </div>
    <div ref="box" class="captions" role="log" :aria-label="t('chat.call.lines')" tabindex="0">
      <p v-for="l in lines" :key="l.id" :data-me="l.me || undefined"><b v-if="l.name">{{ l.name }}</b>{{ l.text }}</p>
      <p v-if="hearing" data-me data-half>{{ hearing }}</p>
      <p v-else-if="mood === 'thinking'" class="dots"><TypingDots :label="t('chat.call.thinking')" /></p>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .stage { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .who { flex: none; max-width: 100%; display: grid; justify-items: center; gap: 4px; padding-top: clamp(8px, 5vh, 52px); transition: padding 0.4s; }
  [data-quiet] .who { padding-top: clamp(20px, 15vh, 150px); }
  .face { position: relative; display: grid; margin-bottom: 18px; }
  .face > * { grid-area: 1 / 1; }
  .face :deep([data-part='avatar']) { border: 0; box-shadow: 0 18px 50px -18px rgb(var(--call-shade-rgb) / 0.8); }
  .face i { border-radius: 50%; background: rgb(var(--call-ink-rgb) / 0.16); opacity: 0; }
  [data-mood='speaking'] .face i, [data-mood='ringing'] .face i { animation: ripple 2.4s ease-out infinite; }
  .face i:nth-child(2) { animation-delay: 0.8s; }
  .face i:nth-child(3) { animation-delay: 1.6s; }
  [data-mood='listening'] .face :deep([data-part='avatar']) { animation: breathe 3.6s ease-in-out infinite; }
  [data-group] h1 { order: -2; font-size: 21px; }
  [data-group] .status { order: -1; margin-bottom: 14px; }
  [data-group] .who, [data-group][data-quiet] .who { grid-template-columns: minmax(0, 1fr); width: 100%; padding-top: clamp(4px, 2vh, 24px); }
  h1 { margin: 0; font-size: 26px; font-weight: 500; letter-spacing: 0.5px; }
  .status { margin: 0; font-size: 15px; font-variant-numeric: tabular-nums; opacity: 0.72; }
  .captions { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 14px; padding: 34px 26px 18px; mask: linear-gradient(transparent, black 42px); outline-offset: -4px; }
  .captions::-webkit-scrollbar { display: none; }
  .captions p { margin: 0; max-width: 92%; font-size: 19px; line-height: 1.6; font-weight: 400; overflow-wrap: anywhere; animation: rise 0.35s ease-out; opacity: 0.55; transition: opacity 0.4s; }
  .captions p:first-child { margin-top: auto; }
  .captions p:last-child { opacity: 1; }
  .captions b { display: block; margin-bottom: 1px; font-size: 13px; font-weight: 500; opacity: 0.75; }
  .captions p[data-me] { align-self: flex-end; text-align: end; font-size: 16px; }
  .captions p[data-half] { opacity: 0.7; font-style: italic; }
  @container call (min-width: 700px) { .captions { width: 640px; align-self: center; } }
  @container call (max-height: 620px) { .face { margin-bottom: 8px; zoom: 0.75; } .who, [data-quiet] .who { gap: 0; padding-top: 0; } }
  /* 手機橫放：頭像在左，字幕在右。 */
  @container call (max-height: 460px) { .stage { flex-direction: row; } .who, :is([data-group], [data-group][data-quiet]) .who { width: 42%; align-content: center; padding-top: 0; } .face { zoom: 0.6; } .captions { width: auto; padding-top: 24px; } }
  @keyframes ripple { from { scale: 1; opacity: 0.9; } to { scale: 2; opacity: 0; } }
  @keyframes breathe { 50% { scale: 1.035; } }
  @keyframes rise { from { translate: 0 10px; opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .face i, .face :deep([data-part='avatar']), .captions p { animation: none; } }
}
</style>
