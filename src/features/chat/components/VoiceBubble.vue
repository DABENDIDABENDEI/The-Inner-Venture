<script setup lang="ts">
// 語音訊息：點一下播放，長度照秒數。文字可以打開看，點文字或按住語音有更多操作。
import { computed, ref } from 'vue'
import type { TalkVoice } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { voiceSettings } from '@/core/voice'
import { voiceState } from '../logic/voice'

const props = defineProps<{ id: string; voice: TalkVoice; text: string; mine?: boolean }>()
const emit = defineEmits<{ play: []; menu: [] }>()
const { t } = useI18n()
const state = computed(() => voiceState(props.id))
const shown = ref(false)
const words = computed(() => shown.value || voiceSettings.value.words)
const BARS = [5, 9, 14, 8, 12, 17, 10, 6, 13, 9, 15, 7, 11, 5]
const bars = computed(() => BARS.slice(0, Math.min(BARS.length, 5 + Math.ceil(props.voice.seconds / 2))))
const HOLD = 480
let timer: ReturnType<typeof setTimeout> | undefined
let held = false
function down(): void {
  held = false
  timer = setTimeout(() => { held = true; emit('menu') }, HOLD)
}
const up = (): void => clearTimeout(timer)
function tap(): void { if (!held) emit('play') }
</script>

<template>
  <span class="voice" :data-state="state" :data-mine="mine || undefined">
    <span class="line">
      <button
        type="button" class="play" :data-voice="id" :aria-label="t(state === 'playing' ? 'chat.voice.stop' : 'chat.voice.play', { n: voice.seconds })"
        @click.stop="tap" @pointerdown="down" @pointerup="up" @pointercancel="up" @pointermove="up" @contextmenu.prevent="emit('menu')"
      >
        <span class="bars" aria-hidden="true"><i v-for="(h, i) in bars" :key="i" :style="{ height: `${h}px`, animationDelay: `${i * -0.13}s` }" /></span>
        <span class="time">{{ t('chat.voice.seconds', { n: voice.seconds }) }}</span>
        <span v-if="!mine && !voice.heard && state === 'idle'" class="new" role="img" :aria-label="t('chat.voice.unheard')" />
      </button>
      <button v-if="!voiceSettings.words" type="button" class="show" :aria-expanded="shown" @click.stop="shown = !shown">{{ t(shown ? 'chat.voice.hide' : 'chat.voice.show') }}</button>
    </span>
    <span v-if="words" class="words">{{ text }}</span>
  </span>
</template>

<style scoped>
@layer features {
  .voice { display: grid; gap: 6px; }
  .line { display: flex; align-items: center; gap: 10px; }
  .play { position: relative; min-height: 26px; display: flex; align-items: center; gap: 9px; color: inherit; -webkit-touch-callout: none; user-select: none; touch-action: manipulation; }
  .play::after { content: ''; position: absolute; inset: -10px -8px; }
  .bars { height: 20px; display: flex; align-items: center; gap: 2.5px; }
  .bars i { width: 2.5px; border-radius: 2px; background: currentColor; opacity: 0.75; }
  .time { font-size: 14px; font-variant-numeric: tabular-nums; }
  .new { width: 7px; height: 7px; border-radius: 50%; background: var(--danger); }
  .show { position: relative; margin-left: auto; padding-left: 10px; border-left: 1px solid currentColor; font-size: 12px; line-height: 1.2; color: inherit; opacity: 0.6; }
  .show::after { content: ''; position: absolute; inset: -14px -10px; }
  .words { padding-top: 7px; border-top: 1px solid var(--hairline); }
  [data-state='playing'] .bars i { opacity: 1; animation: beat 0.9s ease-in-out infinite alternate; }
  [data-state='loading'] .bars i { animation: wait 1s ease-in-out infinite alternate; }
  @keyframes beat { from { transform: scaleY(0.45); } to { transform: scaleY(1.15); } }
  @keyframes wait { from { opacity: 0.25; } to { opacity: 0.8; } }
  @media (prefers-reduced-motion: reduce) { .bars i { animation-duration: 3s; } }
}
</style>
