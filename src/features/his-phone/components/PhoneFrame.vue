<script setup lang="ts">
// 他的手機本身：手機上鋪滿整個畫面，電腦上是放在中間的一支手機。桌布、狀態列、底部那條橫線都在這裡。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { batteryOf, useClock } from '../composables/useClock'
import { note } from '../composables/useNote'
import { toneOf } from '../logic/wall'
import type { Look } from '../types'
import HisWall from './HisWall.vue'

const props = defineProps<{ screen: string; id: string; look?: Look; dim?: boolean; clock?: boolean; ink?: 'wall' | 'app'; backLabel: string; homeLabel?: string }>()
defineEmits<{ back: []; more: []; home: [] }>()
const { t } = useI18n()
const { now, time } = useClock()
const battery = computed(() => batteryOf(props.id, now.value))
const tone = computed(() => toneOf(props.id, props.look))
</script>

<template>
  <section class="his" :data-screen="screen" data-feature="his-phone" :data-tone="tone">
    <div class="device" data-part="his-screen" :data-ink="ink">
      <HisWall :id="id" :look="look" :dim="dim" />
      <slot name="under" />
      <header class="bar">
        <button type="button" class="tap back" data-back :aria-label="backLabel" @click="$emit('back')"><Icon name="back" :size="20" :stroke-width="2" /></button>
        <time v-if="clock" class="time">{{ time }}</time>
        <span class="sys" aria-hidden="true">
          <svg viewBox="0 0 18 12" width="17" height="11"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" opacity="0.4" /></svg>
          <span class="cell" :data-low="battery < 20 || undefined"><i :style="{ width: `${battery}%` }" /></span><b>{{ battery }}</b>
        </span>
        <button v-if="!homeLabel" type="button" class="tap" data-act="more" :aria-label="t('common.more')" @click="$emit('more')"><Icon name="more" :size="19" :stroke-width="2.6" class="dots" /></button>
      </header>
      <div class="inside"><slot /></div>
      <Transition name="note"><p v-if="note" :key="note.text" class="note" data-part="found" role="status"><b>{{ note.title }}</b>{{ note.text }}</p></Transition>
      <button v-if="homeLabel" type="button" class="line" data-act="home" :aria-label="homeLabel" @click="$emit('home')"><i /></button>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .his { position: relative; height: 100%; }
  .device { position: relative; height: 100%; overflow: hidden; display: flex; flex-direction: column; container: his / size; color: rgb(var(--his-ink-rgb)); background: var(--his-near); isolation: isolate; font-weight: var(--weight-regular); text-shadow: none; }
  .device[data-ink='app'] { color: rgb(var(--his-text-rgb)); }
  .bar { position: relative; z-index: 5; flex: none; height: calc(var(--screen-top) + 38px); padding: var(--screen-top) 8px 0; display: flex; align-items: center; gap: 2px; font-size: 14px; font-variant-numeric: tabular-nums; }
  .tap { position: relative; width: 40px; height: 38px; flex: none; display: grid; place-items: center; color: inherit; border-radius: 50%; }
  .tap::after { content: ''; position: absolute; inset: -3px -2px; }
  .dots { transform: rotate(90deg); }
  .time { font-weight: 500; letter-spacing: 0.3px; }
  .sys:last-child { padding-inline-end: 12px; }
  .sys { margin-inline-start: auto; display: flex; align-items: center; gap: 6px; font-size: 12px; }
  .sys svg { fill: currentColor; }
  .sys b { font-weight: 500; }
  .cell { width: 23px; height: 11px; padding: 1.5px; border: 1px solid currentColor; border-radius: 3.5px; }
  .cell i { display: block; height: 100%; border-radius: 1.5px; background: currentColor; }
  .cell[data-low] i { background: var(--his-alert); }
  .inside { position: relative; z-index: 2; flex: 1; min-height: 0; }
  .line { position: relative; z-index: 6; flex: none; height: calc(26px + var(--safe-bottom)); padding-bottom: var(--safe-bottom); display: grid; place-items: center; color: inherit; }
  .line i { width: 128px; height: 5px; border-radius: 3px; background: currentColor; opacity: 0.8; }
  .note { position: absolute; z-index: 8; top: calc(var(--screen-top) + 44px); left: 12px; right: 12px; padding: 13px 16px; border-radius: 20px; display: flex; flex-direction: column; gap: 3px; font-size: 14px; line-height: 1.55; color: rgb(var(--his-text-rgb)); background: var(--his-card); box-shadow: 0 12px 30px -12px rgb(var(--his-shade-rgb) / 0.6); }
  .note b { font-size: 12px; font-weight: 500; color: var(--his-accent); }
  .note-enter-active, .note-leave-active { transition: transform 0.4s cubic-bezier(.2, .9, .3, 1.1), opacity 0.3s ease; }
  .note-enter-from, .note-leave-to { transform: translateY(-24px); opacity: 0; }
  @container phone (min-width: 700px) {
    .his { display: grid; place-items: center; padding: 18px; }
    /* 電腦：後面鋪滿同一個顏色，中間放手機。 */
    .his::before { content: ''; position: fixed; inset: 0; z-index: -1; background: linear-gradient(180deg, var(--his-sky-1), var(--his-mid)); }
    .device { width: min(400px, 100%); height: min(100%, 844px); border: 9px solid var(--his-frame); border-radius: 46px; box-shadow: 0 30px 70px -24px rgb(var(--his-shade-rgb) / 0.8), 0 0 0 1.5px rgb(var(--his-ink-rgb) / 0.16); }
    .bar { height: 44px; padding: 6px 14px 0; }
    .line { height: 24px; padding: 0; }
    .note { top: 54px; }
  }
  @media (prefers-reduced-motion: reduce) { .note-enter-active, .note-leave-active { transition: none; } }
}
</style>
