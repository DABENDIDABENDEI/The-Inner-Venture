<script setup lang="ts">
// 鎖屏：桌布上顯示日期、農曆、大時間和還沒看的通知。上滑或點提示解鎖，有密碼就接著輸入密碼；點一則通知，解鎖後直接打開那裡。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { formatLunar, formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import { Icon, useSwipeUnlock } from '@/ui'
import LockCode from './lock/LockCode.vue'
import LockNotices from './lock/LockNotices.vue'
import WallpaperLayer from './WallpaperLayer.vue'
import { useNow } from '../composables/useNow'
import type { Unread } from '../composables/useInbox'
import { passcode, unlock } from '../composables/useLock'

const { t } = useI18n()
const router = useRouter()
const now = useNow()
const time = computed(() => formatTime(now.value))
const date = computed(() => [formatMonthDayWeekday(now.value), formatLunar(now.value)].filter(Boolean).join('  '))
/** 正在輸入密碼。 */
const asking = ref(false)
let target: Unread | undefined
/** 先換好畫面再打開鎖，才不會看到上一個畫面。 */
async function enter(): Promise<void> {
  const to = target?.link
  target = undefined
  if (to) await router.push(featureRoute(to.feature, to.screen, to.query)).catch(() => undefined)
  unlock()
}
function next(): void {
  if (passcode.value) asking.value = true
  else void enter()
}
function open(item: Unread): void {
  target = item
  next()
}
function back(): void {
  asking.value = false
  target = undefined
}
const swipe = useSwipeUnlock(next)
/** 有密碼時桌布留在原地，只有時間往上走，不會露出後面的畫面。 */
const moving = computed(() => ({
  transform: swipe.leaving.value ? 'translateY(-100%)' : `translateY(${swipe.offset.value}px)`,
  opacity: swipe.leaving.value ? 0 : 1,
  transition: swipe.dragging.value ? 'none' : undefined,
}))
</script>

<template>
  <div
    data-part="lock-screen" class="lock" :style="passcode ? undefined : moving" :data-state="asking ? 'code' : undefined" role="dialog" :aria-label="t('shell.lock.label')"
    @pointerdown="!asking && swipe.down($event)" @pointermove="swipe.moveTo" @pointerup="swipe.up" @pointercancel="swipe.up" @wheel.passive="!asking && swipe.wheel($event)"
  >
    <WallpaperLayer place="home" />
    <span class="shade" aria-hidden="true" />
    <LockCode v-if="asking" @done="enter" @back="back" />
    <div v-else class="face" :style="passcode ? moving : undefined">
      <Icon name="lock" :size="22" class="pad" />
      <div data-part="date-line" class="date">{{ date }}</div>
      <time data-part="clock" class="clock">{{ time }}</time>
      <LockNotices class="list" @open="open" />
      <button type="button" class="hint" @click="swipe.leave">
        <Icon name="up" :size="20" class="chev" />
        <span>{{ t('shell.lock.hint') }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .lock {
    position: absolute; inset: 0; z-index: 40; display: flex; flex-direction: column; align-items: center;
    padding: calc(var(--screen-top) + 28px) 24px calc(var(--safe-bottom) + 28px);
    box-shadow: 0 10px 40px rgb(var(--shadow-rgb) / 0.35);
    text-shadow: var(--text-shadow); touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab;
    transition: transform 0.28s cubic-bezier(.2, .8, .2, 1), opacity 0.28s ease; zoom: var(--ui-zoom, 1);
  }
  .lock[data-state='code'] { cursor: auto; }
  /* 矮的手機輸入密碼時，上下少留一點，「取消」才放得下。 */
  @media (max-height: 620px) { .lock[data-state='code'] { padding-block: calc(var(--screen-top) + 10px) calc(var(--safe-bottom) + 8px); } }
  .lock > :where(:not([data-part=wallpaper], .shade)) { position: relative; z-index: 1; }
  .face { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; transition: transform 0.28s cubic-bezier(.2, .8, .2, 1), opacity 0.28s ease; }
  .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgb(var(--well-rgb) / 0.16), transparent 40%, rgb(var(--well-rgb) / 0.22)); }
  .pad { opacity: 0.9; }
  .date { margin-top: 18px; font-size: 15px; letter-spacing: 1px; white-space: pre; }
  .clock { display: block; margin-top: 4px; font-size: 84px; font-weight: var(--weight-light); line-height: 1.05; letter-spacing: 2px; text-shadow: var(--text-glow); }
  .list { margin-top: clamp(20px, 5cqh, 48px); }
  .hint { flex: none; margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 20px; font-size: 13px; letter-spacing: 2px; opacity: 0.9; }
  @media (prefers-reduced-motion: reduce) { .lock, .face { transition: none; } }
}
</style>
