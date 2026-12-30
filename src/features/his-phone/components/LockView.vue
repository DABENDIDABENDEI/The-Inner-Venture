<script setup lang="ts">
// 他的鎖屏：大時鐘、通知；往上滑（或點底部）解鎖。有密碼的接著輸入密碼，連錯幾次就可以看密碼。點通知解鎖後直接打開那一則。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon, PassPad, useSwipeUnlock } from '@/ui'
import { useClock } from '../composables/useClock'
import { TRIES } from '../composables/useUnlock'
import { CODE_LENGTH } from '../logic/passcode'
import { useWhen } from '../composables/useWhen'
import type { LockInfo, Notice } from '../types'

const asking = defineModel<boolean>('asking', { required: true })
const props = defineProps<{ info: LockInfo; code: string; wrong: boolean; misses: number }>()
const emit = defineEmits<{ press: [key: string]; open: [notice?: Notice] }>()
const { t } = useI18n()
const { time, date } = useClock()
const when = useWhen()
const shown = ref(false)
function unlock(): void {
  if (props.info.lock) asking.value = true
  else emit('open')
}
const swipe = useSwipeUnlock(unlock)
const style = computed(() => ({
  transform: swipe.leaving.value ? 'translateY(-40%)' : `translateY(${swipe.offset.value * 0.6}px)`,
  opacity: swipe.leaving.value ? 0 : 1 + swipe.offset.value / 420,
  transition: swipe.dragging.value ? 'none' : undefined,
}))
function tap(notice: Notice): void {
  emit('open', notice)
  if (props.info.lock) asking.value = true
}
</script>

<template>
  <div v-if="!asking" class="lock" data-part="his-lock" @pointerdown="swipe.down" @pointermove="swipe.moveTo" @pointerup="swipe.up" @pointercancel="swipe.up" @wheel.passive="swipe.wheel">
    <div class="face" :style="style">
      <Icon :name="info.lock ? 'lock' : 'unlock'" :size="19" class="key" />
      <span class="date">{{ date }}</span>
      <time class="time">{{ time }}</time>
      <TransitionGroup name="drop" tag="div" class="notices">
        <button v-for="n in info.notices" :key="n.id" type="button" class="notice" data-part="notice" @click="tap(n)">
          <AvatarBlob :seed="n.seed" :asset-id="n.avatarId" :size="38" shape="soft" />
          <span class="body"><span class="head"><b>{{ n.from }}</b><span>{{ when(n.at) }}</span></span><span class="text">{{ n.text }}</span></span>
        </button>
      </TransitionGroup>
    </div>
    <slot />
    <button type="button" class="unlock" data-act="unlock" @click="swipe.leave"><Icon name="up" :size="18" class="up" />{{ t('his-phone.unlock') }}</button>
  </div>
  <div v-else class="code">
    <PassPad class="pass" :code="code" :wrong="wrong" :length="CODE_LENGTH" :title="t(wrong ? 'his-phone.wrong' : 'his-phone.enterCode')" @press="emit('press', $event)">
      <p v-if="info.lock" class="hint">{{ shown ? t('his-phone.codeIs', { code: info.lock.code }) : info.lock.hint }}</p>
    </PassPad>
    <div class="help">
      <p v-if="misses >= TRIES && info.lock?.give" class="give">{{ info.lock.give }}</p>
      <button v-if="!shown && misses >= TRIES" type="button" data-act="show-code" @click="shown = true">{{ t('his-phone.showCode') }}</button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .lock { height: 100%; display: flex; flex-direction: column; padding: 6px 14px calc(14px + var(--safe-bottom)); touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
  .face { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; transition: transform 0.28s cubic-bezier(.2, .8, .2, 1), opacity 0.28s ease; }
  .key { opacity: 0.85; }
  .date { margin-top: 12px; font-size: 16px; letter-spacing: 1px; text-shadow: 0 1px 8px rgb(var(--his-shade-rgb) / 0.35); }
  .time { font-size: 92px; font-weight: var(--weight-light); line-height: 1.02; letter-spacing: 1px; font-variant-numeric: tabular-nums; text-shadow: 0 2px 18px rgb(var(--his-shade-rgb) / 0.35); }
  .notices { width: 100%; margin-top: auto; padding-bottom: 14px; display: flex; flex-direction: column; gap: 9px; }
  .notice { width: 100%; padding: 11px 13px; display: flex; align-items: center; gap: 11px; text-align: start; color: inherit; border-radius: 20px; background: rgb(var(--his-ink-rgb) / 0.2); border: 1px solid rgb(var(--his-ink-rgb) / 0.16); backdrop-filter: blur(20px) saturate(1.3); -webkit-backdrop-filter: blur(20px) saturate(1.3); }
  .notice :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .head { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; opacity: 0.92; }
  .head b { font-size: 14px; font-weight: 500; }
  .text { font-size: 14px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .unlock { flex: none; align-self: center; min-height: 52px; padding: 0 26px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; font-size: 13px; letter-spacing: 2px; color: inherit; opacity: 0.92; }
  .up { animation: nudge 2.4s ease-in-out infinite; }
  .pass { --pad-rgb: var(--his-ink-rgb); }
  .code { height: 100%; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; align-items: center; padding: clamp(4px, 7cqh, 64px) 18px calc(14px + var(--safe-bottom)); gap: 14px; animation: in 0.25s ease-out; }
  .hint { min-height: 2.9em; font-size: 14px; line-height: 1.45; text-align: center; opacity: 0.95; }
  .help { margin-top: auto; min-height: 74px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; font-size: 14px; text-align: center; }
  .give { animation: in 0.4s ease-out; }
  .help button { min-height: 40px; padding: 0 12px; font-size: 13.5px; color: inherit; text-decoration: underline; text-underline-offset: 4px; }
  .drop-enter-active { transition: transform 0.45s cubic-bezier(.2, .9, .3, 1.1), opacity 0.3s ease; }
  .drop-enter-from { transform: translateY(26px) scale(0.96); opacity: 0; }
  @keyframes in { from { opacity: 0; transform: translateY(18px); } }
  @keyframes nudge { 50% { transform: translateY(-5px); } }
  @container his (max-height: 660px) { .time { font-size: 66px; } .notice:nth-child(n + 3) { display: none; } }
  @container his (max-height: 460px) { .key, .notice:nth-child(n + 2) { display: none; } .date { margin-top: 0; font-size: 14px; } .time { font-size: 46px; } .unlock { min-height: 44px; } .help { min-height: 0; } }
  @media (prefers-reduced-motion: reduce) { .up, .code, .give { animation: none; } .face { transition: none; } }
}
</style>
