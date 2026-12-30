<script setup lang="ts">
// 按住說話：放開就傳，往左上滑取消，往右上滑改成放進輸入框。點一下也能開始，再點一下結束。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { canHear } from '@/core/voice'
import { clockOf, Icon, showToast } from '@/ui'
import { useRecorder, type Recording } from '../composables/useRecorder'

const emit = defineEmits<{ send: [recording: Recording]; write: [text: string] }>()
const { t } = useI18n()
type Zone = 'send' | 'cancel' | 'write'
const zone = ref<Zone>('send')
const { state, text, level, seconds, start, stop, drop } = useRecorder(() => { void finish() })
const on = computed(() => state.value === 'on' || state.value === 'opening')
const pad = ref<HTMLElement>()
/** 按下去不到這麼久就放開，當成點一下：繼續錄，再點一次才結束。 */
const TAP = 350
let pressed = 0
let holding = false

async function begin(): Promise<void> {
  zone.value = 'send'
  const failed = await start()
  if (failed) return showToast(t(`common.voice.${failed}`), 'error')
  // 還在問麥克風權限時就放開了。
  if (!holding && Date.now() - pressed > TAP) drop()
}
async function finish(): Promise<void> {
  if (state.value !== 'on') return
  const to = zone.value
  if (to === 'cancel') return drop()
  const got = await stop()
  if (typeof got === 'string') return showToast(t(`common.voice.${got}`), 'error')
  if (!got.text) return showToast(t('chat.voice.nothing'))
  if (to === 'write') emit('write', got.text)
  else emit('send', got)
}
function down(e: PointerEvent): void {
  if (state.value === 'reading') return
  if (on.value) return void finish()
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  pressed = Date.now()
  holding = true
  navigator.vibrate?.(12)
  void begin()
}
function move(e: PointerEvent): void {
  if (!holding || !pad.value) return
  const { left, width, top } = pad.value.getBoundingClientRect()
  const next: Zone = e.clientY > top + 64 ? 'send' : e.clientX < left + width / 2 ? 'cancel' : 'write'
  if (next !== zone.value) navigator.vibrate?.(8)
  zone.value = next
}
function up(): void {
  if (!holding) return
  holding = false
  if (Date.now() - pressed > TAP) void finish()
}
const key = (e: KeyboardEvent): void => {
  if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return
  e.preventDefault()
  if (on.value) void finish()
  else { pressed = Date.now(); void begin() }
}
function choose(to: Zone): void { zone.value = to; void finish() }
const size = computed(() => ({ scale: `${1 + Math.min(0.5, level.value * 3)}` }))
</script>

<template>
  <div ref="pad" class="pad" :data-state="state" :data-zone="zone">
    <p v-if="!canHear()" class="none">{{ t('chat.voice.unsupported') }}<RouterLink to="/settings/voice">{{ t('chat.voice.setup') }}</RouterLink></p>
    <template v-else>
      <div class="zones">
        <button type="button" class="zone" data-zone="cancel" :disabled="!on" @click="choose('cancel')"><Icon name="close" :size="18" />{{ t('common.cancel') }}</button>
        <button type="button" class="zone" data-zone="write" :disabled="!on" @click="choose('write')"><Icon name="edit" :size="17" />{{ t('chat.voice.write') }}</button>
      </div>
      <button type="button" class="mic" :aria-label="t(on ? 'chat.voice.finish' : 'chat.voice.hold')" :aria-pressed="on" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key" @contextmenu.prevent>
        <i class="glow" :style="size" /><Icon name="mic" :size="32" :stroke-width="1.6" />
      </button>
      <p class="hint" role="status">
        <span v-if="state === 'reading'">{{ t('chat.voice.reading') }}</span>
        <template v-else-if="on"><b>{{ clockOf(seconds) }}</b><span class="heard">{{ text || t('chat.voice.listening') }}</span></template>
        <span v-else>{{ t('chat.voice.hold') }}</span>
      </p>
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .pad { position: relative; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 12px; padding: 8px 0 14px; }
  .none { margin: auto; max-width: 300px; text-align: center; font-size: 14px; line-height: 1.6; color: var(--text-soft); }
  .none a { display: block; min-height: 44px; line-height: 44px; color: var(--accent); }
  .zones { position: absolute; inset: 10px 0 auto; display: flex; justify-content: space-between; opacity: 0; transition: opacity 0.15s; }
  .zone { min-width: 96px; min-height: 40px; padding: 0 16px; display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 20px; background: var(--room-field, var(--ghost-bg)); font-size: 14px; transition: background 0.15s, scale 0.15s; }
  [data-state='on'] .zones, [data-state='opening'] .zones { opacity: 1; }
  [data-zone='cancel'] .zone[data-zone='cancel'] { scale: 1.08; background: var(--danger); color: var(--pill-text); }
  [data-zone='write'] .zone[data-zone='write'] { scale: 1.08; background: var(--pill-bg); color: var(--pill-text); }
  .mic { position: relative; width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center; background: var(--pill-bg); color: var(--pill-text); touch-action: none; user-select: none; -webkit-touch-callout: none; transition: scale 0.15s; }
  .mic[aria-pressed='true'] { scale: 1.06; background: var(--accent); }
  .glow { position: absolute; inset: 0; z-index: -1; border-radius: 50%; background: var(--accent); opacity: 0.22; transition: scale 0.08s linear; }
  [data-state='on'] .glow { animation: breathe 1.5s ease-in-out infinite alternate; }
  .hint { width: 100%; min-height: 21px; margin: 0; display: flex; justify-content: center; gap: 8px; font-size: 14px; line-height: 1.5; color: var(--text-soft); }
  .hint b { font-weight: 500; font-variant-numeric: tabular-nums; color: var(--text); }
  .heard { max-width: 78%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; direction: rtl; unicode-bidi: plaintext; }
  @keyframes breathe { to { scale: 1.32; } }
  @media (prefers-reduced-motion: reduce) { .glow { animation: none; } }
}
</style>
